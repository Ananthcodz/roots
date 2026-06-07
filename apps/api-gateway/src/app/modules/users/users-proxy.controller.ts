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
import * as express from 'express';
import { ProxyService } from '../../proxy/proxy.service';
import { JwtAuthGuard } from '../../guards/jwt.guard';
import { RolesGuard } from '../../guards/roles.guard';
import { Roles } from '../../decorators/roles.decorator';
import { UpdateUserDetailsDto } from '../../dto/updateUserDetails.dto';
import { UserSearchQueryDto } from '@org/shared-types';
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller({ path: 'users', version: '1' })
export class UsersProxyController {
  constructor(private readonly proxyService: ProxyService) {}

  private get userUrl() {
    return this.proxyService.serviceUrls.user;
  }

  @Roles('ADMIN')
  @Get()
  listUsers(@Req() req: express.Request, @Query() query: UserSearchQueryDto) {
    return this.proxyService.forward(req, `${this.userUrl}/api/v1/users`, undefined, 'user');
  }

  @Roles('ADMIN', 'USER')
  @Get('me')
  getOwnDetails(@Req() req: express.Request) {
    return this.proxyService.forward(req, `${this.userUrl}/api/v1/users/me`, undefined, 'user');
  }

  @Roles('ADMIN', 'USER')
  @Get(':userId')
  getUserById(@Req() req: express.Request, @Param('userId', ParseIntPipe) userId: number) {
    return this.proxyService.forward(req, `${this.userUrl}/api/v1/users/${userId}`, undefined, 'user');
  }

  @Roles('ADMIN', 'USER')
  @Patch('me')
  updateOwnDetails(@Req() req: express.Request, @Body() body: UpdateUserDetailsDto) {
    return this.proxyService.forward(req, `${this.userUrl}/api/v1/users/me`, body, 'user');
  }

  @Roles('ADMIN')
  @Patch(':userId')
  updateDetails(
    @Req() req: express.Request,
    @Param('userId', ParseIntPipe) userId: number,
    @Body() body: UpdateUserDetailsDto,
  ) {
    return this.proxyService.forward(req, `${this.userUrl}/api/v1/users/${userId}`, body, 'user');
  }
}
