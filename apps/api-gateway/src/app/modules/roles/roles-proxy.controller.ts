import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  Req,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';
import type { Request } from 'express';
import { ProxyService } from '../../proxy/proxy.service';
import { JwtAuthGuard } from '../../guards/jwt.guard';

@UseGuards(JwtAuthGuard)
@Controller({ path: 'roles', version: '1' })
export class RolesProxyController {
  constructor(private readonly proxyService: ProxyService) {}

  private get userUrl() {
    return this.proxyService.serviceUrls.user;
  }

  @Get()
  getAllRoles(@Req() req: Request) {
    return this.proxyService.forward(req, `${this.userUrl}/api/v1/roles`, undefined, 'user');
  }

  @Get('user/:userId')
  getUserRoles(@Req() req: Request, @Param('userId', ParseIntPipe) userId: number) {
    return this.proxyService.forward(req, `${this.userUrl}/api/v1/roles/user/${userId}`, undefined, 'user');
  }

  @Post('user/:userId')
  assignRole(
    @Req() req: Request,
    @Param('userId', ParseIntPipe) userId: number,
    @Body() body: {roleName: string},
  ) {
    return this.proxyService.forward(req, `${this.userUrl}/api/v1/roles/user/${userId}`, body, 'user');
  }

  @Delete('user/:userId')
  removeRole(
    @Req() req: Request,
    @Param('userId', ParseIntPipe) userId: number,
    @Body() body: {roleName: string},
  ) {
    return this.proxyService.forward(req, `${this.userUrl}/api/v1/roles/user/${userId}`, body, 'user');
  }
}
