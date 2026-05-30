import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  Req,
  Query,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';
import type { Request } from 'express';
import { ProxyService } from '../../proxy/proxy.service';
import { JwtAuthGuard } from '../../guards/jwt.guard';
import { RolesGuard } from '../../guards/roles.guard';
import { Roles } from '../../decorators/roles.decorator';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller({ path: 'users', version: '1' })
export class UsersProxyController {
  constructor(private readonly proxyService: ProxyService) {}

  private get userUrl() {
    return this.proxyService.serviceUrls.user;
  }

  @Roles('admin')
  @Get()
  listUsers(@Req() req: Request, @Query() query: any) {
    return this.proxyService.forward(req, `${this.userUrl}/api/v1/users`, undefined, 'user');
  }

  @Roles('admin', 'user')
  @Get('me')
  getOwnDetails(@Req() req: Request) {
    return this.proxyService.forward(req, `${this.userUrl}/api/v1/users/me`, undefined, 'user');
  }

  @Roles('admin', 'user')
  @Get(':userId')
  getUserById(@Req() req: Request, @Param('userId', ParseIntPipe) userId: number) {
    return this.proxyService.forward(req, `${this.userUrl}/api/v1/users/${userId}`, undefined, 'user');
  }

  @Roles('admin', 'user')
  @Patch('me')
  updateOwnDetails(@Req() req: Request, @Body() body: any) {
    return this.proxyService.forward(req, `${this.userUrl}/api/v1/users/me`, body, 'user');
  }

  @Roles('admin')
  @Patch(':userId')
  updateDetails(
    @Req() req: Request,
    @Param('userId', ParseIntPipe) userId: number,
    @Body() body: any,
  ) {
    return this.proxyService.forward(req, `${this.userUrl}/api/v1/users/${userId}`, body, 'user');
  }
}
