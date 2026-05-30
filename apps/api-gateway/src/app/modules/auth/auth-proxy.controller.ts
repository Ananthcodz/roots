import {
  Controller,
  Post,
  Req,
  Body,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { ProxyService } from '../../proxy/proxy.service';
import { Public } from '../../decorators/public.decorator';
import { JwtAuthGuard } from '../../guards/jwt.guard';

// Auth routes are unversioned to match auth-service: /api/auth/...
@Controller({ path: 'auth', version: 'v1' })
export class AuthProxyController {
  constructor(private readonly proxyService: ProxyService) {}

  private get authUrl() {
    return this.proxyService.serviceUrls.auth;
  }

  @Public()
  @Post('register')
  register(@Req() req: Request, @Body() body: any) {
    return this.proxyService.forward(req, `${this.authUrl}/api/auth/register`, body, 'auth');
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Req() req: Request, @Body() body: any) {
    return this.proxyService.forward(req, `${this.authUrl}/api/auth/login`, body, 'auth');
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  refresh(@Req() req: Request, @Body() body: any) {
    return this.proxyService.forward(req, `${this.authUrl}/api/auth/refresh`, body, 'auth');
  }

  @Public()
  @Post('forgot-password')
  forgotPassword(@Req() req: Request, @Body() body: any) {
    return this.proxyService.forward(req, `${this.authUrl}/api/auth/forgot-password`, body, 'auth');
  }

  @Public()
  @Post('google')
  googleLogin(@Req() req: Request, @Body() body: any) {
    return this.proxyService.forward(req, `${this.authUrl}/api/auth/google`, body, 'auth');
  }

  @UseGuards(JwtAuthGuard)
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  logout(@Req() req: Request, @Body() body: any) {
    return this.proxyService.forward(req, `${this.authUrl}/api/auth/logout`, body, 'auth');
  }

  @UseGuards(JwtAuthGuard)
  @Post('reset-password')
  resetPassword(@Req() req: Request, @Body() body: any) {
    return this.proxyService.forward(req, `${this.authUrl}/api/auth/reset-password`, body, 'auth');
  }

  @UseGuards(JwtAuthGuard)
  @Post('change-password')
  changePassword(@Req() req: Request, @Body() body: any) {
    return this.proxyService.forward(req, `${this.authUrl}/api/auth/change-password`, body, 'auth');
  }
}
