import {
  Controller,
  Post,
  Get,
  Delete,
  Req,
  Body,
  Param,
  ParseIntPipe,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
<<<<<<< HEAD
import type { Request } from 'express';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
=======
import {
  RegisterDto,
  LoginDto,
  RefreshDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  ChangePasswordDto,
  LogoutDto,
} from '../../dto/index'
import type * as express from 'express';
>>>>>>> a488ba2 (Fixed warnings and errors before deployment)
import { ProxyService } from '../../proxy/proxy.service';
import { Public } from '../../decorators/public.decorator';
import { JwtAuthGuard } from '../../guards/jwt.guard';

@ApiTags('auth')
@Controller({ path: 'auth', version: '1' })
export class AuthProxyController {
  constructor(private readonly proxyService: ProxyService) {}

  private get authUrl() {
    return this.proxyService.serviceUrls.auth;
  }

  @Public()
  @Post('register')
<<<<<<< HEAD
  @ApiOperation({ summary: 'Register a new user' })
  register(@Req() req: Request, @Body() body: any) {
    return this.proxyService.forward(req, `${this.authUrl}/api/v1/auth/register`, body, 'auth');
=======
  register(@Req() req: express.Request, @Body() body: RegisterDto) {
    return this.proxyService.forward(req, `${this.authUrl}/api/auth/register`, body, 'auth');
>>>>>>> a488ba2 (Fixed warnings and errors before deployment)
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
<<<<<<< HEAD
  @ApiOperation({ summary: 'Login with email and password' })
  login(@Req() req: Request, @Body() body: any) {
    return this.proxyService.forward(req, `${this.authUrl}/api/v1/auth/login`, body, 'auth');
=======
  login(@Req() req: express.Request, @Body() body: LoginDto) {
    return this.proxyService.forward(req, `${this.authUrl}/api/auth/login`, body, 'auth');
>>>>>>> a488ba2 (Fixed warnings and errors before deployment)
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
<<<<<<< HEAD
  @ApiOperation({ summary: 'Rotate refresh token' })
  refresh(@Req() req: Request, @Body() body: any) {
    return this.proxyService.forward(req, `${this.authUrl}/api/v1/auth/refresh`, body, 'auth');
=======
  refresh(@Req() req: express.Request, @Body() body: RefreshDto) {
    return this.proxyService.forward(req, `${this.authUrl}/api/auth/refresh`, body, 'auth');
>>>>>>> a488ba2 (Fixed warnings and errors before deployment)
  }

  @Public()
  @Post('forgot-password')
<<<<<<< HEAD
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Request password reset email' })
  forgotPassword(@Req() req: Request, @Body() body: any) {
    return this.proxyService.forward(req, `${this.authUrl}/api/v1/auth/forgot-password`, body, 'auth');
  }

  @Public()
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reset password using token from email' })
  resetPassword(@Req() req: Request, @Body() body: any) {
    return this.proxyService.forward(req, `${this.authUrl}/api/v1/auth/reset-password`, body, 'auth');
  }

  @Public()
  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify email address with token' })
  verifyEmail(@Req() req: Request, @Body() body: any) {
    return this.proxyService.forward(req, `${this.authUrl}/api/v1/auth/verify-email`, body, 'auth');
=======
  forgotPassword(@Req() req: express.Request, @Body() body: ForgotPasswordDto) {
    return this.proxyService.forward(req, `${this.authUrl}/api/auth/forgot-password`, body, 'auth');
>>>>>>> a488ba2 (Fixed warnings and errors before deployment)
  }

  @Public()
  @Post('google')
<<<<<<< HEAD
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'OAuth2 login via Google' })
  googleLogin(@Req() req: Request, @Body() body: any) {
    return this.proxyService.forward(req, `${this.authUrl}/api/v1/auth/google`, body, 'auth');
=======
  googleLogin(@Req() req: express.Request, @Body() body: { code: string; redirectUri: string }) {
    return this.proxyService.forward(req, `${this.authUrl}/api/auth/google`, body, 'auth');
>>>>>>> a488ba2 (Fixed warnings and errors before deployment)
  }

  @UseGuards(JwtAuthGuard)
  @Post('logout')
  @HttpCode(HttpStatus.OK)
<<<<<<< HEAD
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Logout (revoke refresh token)' })
  logout(@Req() req: Request, @Body() body: any) {
    return this.proxyService.forward(req, `${this.authUrl}/api/v1/auth/logout`, body, 'auth');
  }

  @UseGuards(JwtAuthGuard)
  @Post('logout-all')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Logout all sessions for current user' })
  logoutAll(@Req() req: Request) {
    return this.proxyService.forward(req, `${this.authUrl}/api/v1/auth/logout-all`, undefined, 'auth');
=======
  logout(@Req() req: express.Request, @Body() body: LogoutDto) {
    return this.proxyService.forward(req, `${this.authUrl}/api/auth/logout`, body, 'auth');
  }

  @UseGuards(JwtAuthGuard)
  @Post('reset-password')
  resetPassword(@Req() req: express.Request, @Body() body: ResetPasswordDto) {
    return this.proxyService.forward(req, `${this.authUrl}/api/auth/reset-password`, body, 'auth');
>>>>>>> a488ba2 (Fixed warnings and errors before deployment)
  }

  @UseGuards(JwtAuthGuard)
  @Post('change-password')
<<<<<<< HEAD
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Change password (authenticated)' })
  changePassword(@Req() req: Request, @Body() body: any) {
    return this.proxyService.forward(req, `${this.authUrl}/api/v1/auth/change-password`, body, 'auth');
  }

  @UseGuards(JwtAuthGuard)
  @Get('sessions')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List active sessions for current user' })
  getSessions(@Req() req: Request) {
    return this.proxyService.forward(req, `${this.authUrl}/api/v1/auth/sessions`, undefined, 'auth');
  }

  @UseGuards(JwtAuthGuard)
  @Delete('sessions/:tokenId')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Revoke a specific session by token ID' })
  revokeSession(@Req() req: Request, @Param('tokenId', ParseIntPipe) tokenId: number) {
    return this.proxyService.forward(req, `${this.authUrl}/api/v1/auth/sessions/${tokenId}`, undefined, 'auth');
=======
  changePassword(@Req() req: express.Request, @Body() body: ChangePasswordDto) {
    return this.proxyService.forward(req, `${this.authUrl}/api/auth/change-password`, body, 'auth');
>>>>>>> a488ba2 (Fixed warnings and errors before deployment)
  }
}
