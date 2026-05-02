import {
  Injectable,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as argon2 from 'argon2';
import * as crypto from 'crypto';
import { JwtService } from '@nestjs/jwt';
import { OAuth2Client } from 'google-auth-library';

import { User } from './entities/user.entity';
import { RefreshToken } from './entities/refresh-token.entity';
import { PasswordReset } from './entities/password-reset.entity';
import { UserProvider } from './entities/user-provider.entity';
import { UserStatus } from './entities/enums';
import {
  RegisterDto,
  LoginDto,
  LogoutDto,
  RefreshDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  ChangePasswordDto,
} from './dto';
import axios from 'axios';

@Injectable()
export class AuthService {
  private googleClient: OAuth2Client;

  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,

    @InjectRepository(RefreshToken)
    private readonly refreshTokenRepo: Repository<RefreshToken>,

    @InjectRepository(PasswordReset)
    private readonly passwordResetRepo: Repository<PasswordReset>,

    @InjectRepository(UserProvider)
    private readonly userProviderRepo: Repository<UserProvider>,

    private readonly jwtService: JwtService,
  ) {
    this.googleClient = new OAuth2Client(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
    );
  }

  async register(dto: RegisterDto) {
    const existing = await this.userRepo.findOne({
      where: { email: dto.email },
    });

    if (existing) {
      throw new ForbiddenException('Email already exists');
    }

    const passwordHash = await argon2.hash(dto.password);

    const user = this.userRepo.create({
      email: dto.email,
      passwordHash,
      firstName: dto.firstName,
      lastName: dto.lastName,
      status: UserStatus.ACTIVE,
    });

    await this.userRepo.save(user);
    return this.issueTokens(user);
  }

  async login(dto: LoginDto) {
    const user = await this.userRepo.findOne({
      where: { email: dto.email },
    });

    if (!user || !user.passwordHash) {
      throw new UnauthorizedException();
    }

    const valid = await argon2.verify(dto.password, user.passwordHash);
    if (!valid) throw new UnauthorizedException();

    if (user.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException();
    }

    return this.issueTokens(user);
  }

  async logout(dto: LogoutDto) {
    await this.refreshTokenRepo.update(
      { userId: dto.userId, token: dto.refreshToken },
      { revoked: true },
    );

    return { message: 'Logged out successfully' };
  }

  async refresh(dto: RefreshDto) {
    const stored = await this.refreshTokenRepo.findOne({
      where: { token: dto.refreshToken, revoked: false },
    });

    if (!stored || stored.expiresAt < new Date()) {
      throw new UnauthorizedException();
    }

    stored.revoked = true;
    await this.refreshTokenRepo.save(stored);

    const user = await this.userRepo.findOne({
      where: { id: stored.userId },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return this.issueTokens(user);
  }

  async getCurrentUser(userId: number) {
    const user = await this.userRepo.findOne({ where: { id: userId } });

    if (!user || user.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException();
    }

    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName ?? `${user.firstName} ${user.lastName}`,
      status: user.status,
    };
  }

  async googleLogin(code: string, redirectUri: string) {
    const { tokens } = await this.googleClient.getToken({
      code,
      redirect_uri: redirectUri,
    });

    if (!tokens.id_token) {
      throw new UnauthorizedException();
    }

    const ticket = await this.googleClient.verifyIdToken({
      idToken: tokens.id_token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    if (!payload) throw new UnauthorizedException();

    const googleUserId = payload.sub;
    const email = payload.email;
    const fullName = payload.name;

    const provider = await this.userProviderRepo.findOne({
      where: { provider: 'google', providerUserId: googleUserId },
      relations: ['user'],
    });

    if (provider) {
      return this.issueTokens(provider.user);
    }

    let user = await this.userRepo.findOne({ where: { email } });

    if (!user) {
      user = await this.userRepo.save(
        this.userRepo.create({
          email,
          fullName,
          emailVerified: true,
          status: UserStatus.ACTIVE,
        }),
      );
    }

    await this.userProviderRepo.save({
      userId: user.id,
      provider: 'google',
      providerUserId: googleUserId,
    });

    return this.issueTokens(user);
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const user = await this.userRepo.findOne({ where: { email: dto.email } });
    if (!user)
      return { message: 'If this email exists, a reset link was sent.' };

    await this.passwordResetRepo.save({
      userId: user.id,
      token: crypto.randomUUID(),
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
    });

    return { message: 'If this email exists, a reset link was sent.' };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const reset = await this.passwordResetRepo.findOne({
      where: { token: dto.token, used: false },
    });

    if (!reset || reset.expiresAt < new Date()) {
      throw new UnauthorizedException();
    }

    await this.userRepo.update(reset.userId, {
      passwordHash: await argon2.hash(dto.newPassword),
    });

    reset.used = true;
    await this.passwordResetRepo.save(reset);

    return { message: 'Password reset successful' };
  }

  async changePassword(dto: ChangePasswordDto) {
    const user = await this.userRepo.findOne({ where: { id: dto.userId } });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    if (!user.passwordHash) {
      throw new ForbiddenException('Password login not enabled');
    }

    const valid = await argon2.verify(dto.currentPassword, user.passwordHash);
    if (!valid) throw new UnauthorizedException();

    user.passwordHash = await argon2.hash(dto.newPassword);
    await this.userRepo.save(user);

    return { message: 'Password changed successfully' };
  }

  async getUserRoles(userId: number): Promise<string[]> {
    const res = await axios.get(
      `http://user-service:3001/roles/user/${userId}`,
    );
    return res.data;
  }

  private async issueTokens(user: User) {
    const roles = await this.getUserRoles(user.id);
    const accessToken = this.jwtService.sign(
      {
        sub: user.id,
        email: user.email,
        roles,
      },
      {
        expiresIn: '15m',
      },
    );

    const refreshToken = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await this.refreshTokenRepo.save({
      userId: user.id,
      token: refreshToken,
      expiresAt,
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName ?? `${user.firstName} ${user.lastName}`,
      },
      accessToken,
      refreshToken,
    };
  }
}
