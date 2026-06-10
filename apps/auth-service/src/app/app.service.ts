import {
  Injectable,
  UnauthorizedException,
  ForbiddenException,
  Inject,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as argon2 from 'argon2';
import * as crypto from 'crypto';
import { JwtService } from '@nestjs/jwt';
import { OAuth2Client } from 'google-auth-library';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom, timeout } from 'rxjs';

import { User } from './entities/user-details.entity';
import { RefreshToken } from './entities/refresh-tokens.entity';
import { PasswordReset } from './entities/password-resets.entity';
import { UserProvider } from './entities/user-providers.entity';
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
import { EmailService } from './email/email.service';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes
const ROLES_RPC_TIMEOUT_MS = 5000;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly googleClient: OAuth2Client;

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
    private readonly emailService: EmailService,

    @Inject('USER_SERVICE')
    private readonly userClient: ClientProxy,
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
      throw new ForbiddenException('Email already in use');
    }

    const passwordHash = await argon2.hash(dto.password);
    const emailVerificationToken = crypto.randomUUID();
    const emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const user = this.userRepo.create({
      email: dto.email,
      passwordHash,
      firstName: dto.firstName,
      lastName: dto.lastName,
      status: UserStatus.ACTIVE,
      isEmailVerified: false,
      emailVerificationToken,
      emailVerificationExpiresAt: emailVerificationExpires,
    });

    await this.userRepo.save(user);

    // Send verification email (non-blocking)
    this.emailService.sendEmailVerification(user.email, emailVerificationToken);

    return this.issueTokens(user);
  }

  async login(dto: LoginDto, ipAddress?: string, deviceInfo?: string) {
    const user = await this.userRepo.findOne({ where: { email: dto.email } });

    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Check account lock
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      const unlockTime = user.lockedUntil.toISOString();
      throw new ForbiddenException(`Account locked until ${unlockTime}`);
    }

    const valid = await argon2.verify(user.passwordHash, dto.password);

    if (!valid) {
      await this.incrementFailedAttempts(user);
      throw new UnauthorizedException('Invalid credentials');
    }

    if (user.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException('Account is not active');
    }

    // Reset failed attempts on successful login
    if (user.failedLoginAttempts > 0) {
      await this.userRepo.update(user.id, {
        failedLoginAttempts: 0,
        lockedUntil: null,
      });
    }

    return this.issueTokens(user, ipAddress, deviceInfo);
  }

  async logout(dto: LogoutDto) {
    await this.refreshTokenRepo.update(
      { userId: dto.userId, token: dto.refreshToken },
      { isRevoked: true },
    );
    return { message: 'Logged out successfully' };
  }

  async logoutAll(userId: number) {
    await this.refreshTokenRepo.update(
      { userId, isRevoked: false },
      { isRevoked: true },
    );
    return { message: 'All sessions terminated' };
  }

  async refresh(dto: RefreshDto, ipAddress?: string, deviceInfo?: string) {
    const stored = await this.refreshTokenRepo.findOne({
      where: { token: dto.refreshToken },
    });

    if (!stored) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    // Token reuse detection — revoke entire family
    if (stored.isRevoked) {
      this.logger.warn(
        `Refresh token reuse detected for family ${stored.familyId} — revoking all family tokens`,
      );
      await this.refreshTokenRepo.update(
        { familyId: stored.familyId },
        { isRevoked: true },
      );
      throw new UnauthorizedException(
        'Refresh token reuse detected — all sessions invalidated',
      );
    }

    if (stored.expiresAt < new Date()) {
      stored.isRevoked = true;
      await this.refreshTokenRepo.save(stored);
      throw new UnauthorizedException('Refresh token expired');
    }

    // Rotate: revoke current token
    stored.isRevoked = true;
    await this.refreshTokenRepo.save(stored);

    const user = await this.userRepo.findOne({ where: { id: stored.userId } });
    if (!user || user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException('User not found or inactive');
    }

    // Issue new token in the same family
    return this.issueTokens(user, ipAddress, deviceInfo, stored.familyId);
  }

  async verifyEmail(token: string) {
    const user = await this.userRepo.findOne({
      where: { emailVerificationToken: token },
    });

    if (
      !user ||
      !user.emailVerificationExpiresAt ||
      user.emailVerificationExpiresAt < new Date()
    ) {
      throw new UnauthorizedException('Invalid or expired verification token');
    }

    await this.userRepo.update(user.id, {
      isEmailVerified: true,
      emailVerificationToken: null,
      emailVerificationExpiresAt: null,
    });

    return { message: 'Email verified successfully' };
  }

  async getSessions(userId: number) {
    const tokens = await this.refreshTokenRepo.find({
      where: { userId, isRevoked: false },
      order: { createdAt: 'DESC' },
    });

    return tokens
      .filter((t) => t.expiresAt > new Date())
      .map((t) => ({
        id: t.id,
        deviceInfo: t.deviceInfo,
        ipAddress: t.ipAddress,
        createdAt: t.createdAt,
        expiresAt: t.expiresAt,
      }));
  }

  async revokeSession(userId: number, tokenId: number) {
    await this.refreshTokenRepo.update(
      { id: tokenId, userId },
      { isRevoked: true },
    );
    return { message: 'Session revoked' };
  }

  async googleLogin(code: string, redirectUri: string) {
    const { tokens } = await this.googleClient.getToken({
      code,
      redirect_uri: redirectUri,
    });

    if (!tokens.id_token) throw new UnauthorizedException();

    const ticket = await this.googleClient.verifyIdToken({
      idToken: tokens.id_token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    if (!payload || !payload.email) throw new UnauthorizedException();

    const email = payload.email;

    const provider = await this.userProviderRepo.findOne({
      where: { provider: 'google', providerUid: payload.sub },
      relations: ['user'],
    });

    if (provider) return this.issueTokens(provider.user);

    let user = await this.userRepo.findOne({ where: { email } });

    if (!user) {
      user = await this.userRepo.save(
        this.userRepo.create({
          email,
          fullName: payload.name,
          isEmailVerified: true,
          status: UserStatus.ACTIVE,
        }),
      );
    }

    await this.userProviderRepo.save({
      userId: user.id,
      provider: 'google',
      providerUid: payload.sub,
    });

    return this.issueTokens(user);
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const user = await this.userRepo.findOne({ where: { email: dto.email } });

    // Always return same message to prevent email enumeration
    const response = {
      message: 'If this email exists, a reset link was sent.',
    };
    if (!user) return response;

    const token = crypto.randomUUID();
    await this.passwordResetRepo.save({
      userId: user.id,
      token,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
    });

    await this.emailService.sendPasswordReset(user.email, token);
    return response;
  }

  async resetPassword(dto: ResetPasswordDto) {
    const reset = await this.passwordResetRepo.findOne({
      where: { token: dto.token, isUsed: false },
    });

    if (!reset || reset.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid or expired reset token');
    }

    await this.userRepo.update(reset.userId, {
      passwordHash: await argon2.hash(dto.newPassword),
      failedLoginAttempts: 0,
      lockedUntil: null,
    });

    reset.isUsed = true;
    await this.passwordResetRepo.save(reset);

    // Revoke all existing sessions on password reset
    await this.refreshTokenRepo.update(
      { userId: reset.userId, isRevoked: false },
      { isRevoked: true },
    );

    return { message: 'Password reset successful' };
  }

  async changePassword(dto: ChangePasswordDto) {
    const user = await this.userRepo.findOne({ where: { id: dto.userId } });

    if (!user) throw new UnauthorizedException('User not found');
    if (!user.passwordHash)
      throw new ForbiddenException('Password login not enabled');

    const valid = await argon2.verify(user.passwordHash, dto.currentPassword);
    if (!valid)
      throw new UnauthorizedException('Current password is incorrect');

    user.passwordHash = await argon2.hash(dto.newPassword);
    await this.userRepo.save(user);

    // Revoke all other sessions on password change
    await this.refreshTokenRepo.update(
      { userId: user.id, isRevoked: false },
      { isRevoked: true },
    );

    return { message: 'Password changed successfully' };
  }

  // Called by RabbitMQ event pattern handler when user's roles change
  async handleRolesChanged(userId: number): Promise<void> {
    await this.refreshTokenRepo.update(
      { userId, isRevoked: false },
      { isRevoked: true },
    );
    this.logger.log(
      `Revoked all sessions for user ${userId} due to role change`,
    );
  }

  async getUserRoles(userId: number): Promise<string[]> {
    try {
      return await firstValueFrom(
        this.userClient
          .send<string[]>('get_user_roles', userId)
          .pipe(timeout(ROLES_RPC_TIMEOUT_MS)),
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.logger.warn(
        `Could not fetch roles for user ${userId} via RabbitMQ: ${message}. Defaulting to [USER]`,
      );
      return ['USER'];
    }
  }

  private async issueTokens(
    user: User,
    ipAddress?: string,
    deviceInfo?: string,
    existingFamilyId?: string,
  ) {
    const roles = await this.getUserRoles(user.id);

    const accessToken = this.jwtService.sign({
      sub: user.id,
      email: user.email,
      roles,
    });

    const refreshTokenValue = crypto.randomUUID();
    const familyId = existingFamilyId ?? crypto.randomUUID();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await this.refreshTokenRepo.save({
      userId: user.id,
      token: refreshTokenValue,
      familyId,
      expiresAt,
      deviceInfo: deviceInfo ?? null,
      ipAddress: ipAddress ?? null,
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName ?? `${user.firstName} ${user.lastName}`,
      },
      accessToken,
      refreshToken: refreshTokenValue,
    };
  }

  private async incrementFailedAttempts(user: User): Promise<void> {
    const attempts = user.failedLoginAttempts + 1;
    const update: Partial<User> = { failedLoginAttempts: attempts };

    if (attempts >= MAX_FAILED_ATTEMPTS) {
      update.lockedUntil = new Date(Date.now() + LOCKOUT_DURATION_MS);
      this.logger.warn(
        `Account locked for user ${user.email} after ${attempts} failed attempts`,
      );
    }

    await this.userRepo.update(user.id, update);
  }
}
