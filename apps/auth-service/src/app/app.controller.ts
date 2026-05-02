import {
  Controller,
  Post,
  Body,
  Req,
  UseGuards
} from '@nestjs/common';
import { HttpCode, HttpStatus } from '@nestjs/common';
import { AuthService } from './app.service';
import { JwtService } from '@nestjs/jwt';
import {
  RegisterDto,
  LoginDto,
  RefreshDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  ChangePasswordDto,
  LogoutDto,
} from './dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { CurrentUser } from '@org/shared-types';
import { Roles } from './decorators/roles.decorator';
import { RolesGuard } from './guards/roles.guards';
import { UserRoles } from './entities/enums';

@UseGuards(RolesGuard)
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService, private readonly jwtService: JwtService) {}

  /*----------------- GENERATE TOKEN (ADMIN ONLY) -------------------*/
  @Roles(UserRoles.ADMIN)
  @Post('generate-test-token')
  @HttpCode(HttpStatus.OK)
  async generateTestToken(
    @CurrentUser() user: { id: number; email: string },
  ) {
    const roles = await this.authService.getUserRoles(user.id);

    const payload = {
      sub: user.id,
      email: user.email,
      roles,
    };

    const token = this.jwtService.sign(payload);

    return {
      access_token: token,
      token_type: 'Bearer',
      expires_in: '7 days',
    };
  }

  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  logout(@Body() dto: LogoutDto, @Req() req: Request) {
    return this.authService.logout(dto);
  }

  @Post('refresh')
  refresh(@Body() dto: RefreshDto) {
    return this.authService.refresh(dto);
  }

  @Post('google')
  googleLogin(@Body() body: { code: string; redirectUri: string }) {
    return this.authService.googleLogin(body.code, body.redirectUri);
  }

  @Post('forgot-password')
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto);
  }

  @Post('reset-password')
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto);
  }

  @Post('change-password')
  @UseGuards(JwtAuthGuard)
  changePassword(@Req() req: Request, @Body() dto: ChangePasswordDto) {
    return this.authService.changePassword(dto);
  }
}
