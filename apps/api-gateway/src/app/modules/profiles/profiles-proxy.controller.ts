import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  Req,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';
import type { Request } from 'express';
import { ProxyService } from '../../proxy/proxy.service';
import { JwtAuthGuard } from '../../guards/jwt.guard';
import { RolesGuard } from '../../guards/roles.guard';
import { Roles } from '../../decorators/roles.decorator';
import { UpdateProfileDetailsDto } from '../../dto/updateProfileDetails.dto';
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller({ path: 'profiles', version: '1' })
export class ProfilesProxyController {
  constructor(private readonly proxyService: ProxyService) {}

  private get userUrl() {
    return this.proxyService.serviceUrls.user;
  }

  @Roles('ADMIN', 'USER')
  @Get('me')
  getOwnProfile(@Req() req: Request) {
    return this.proxyService.forward(req, `${this.userUrl}/api/v1/profiles/me`, undefined, 'user');
  }

  @Roles('ADMIN', 'USER')
  @Get(':userId')
  getUserProfile(@Req() req: Request, @Param('userId', ParseIntPipe) userId: number) {
    return this.proxyService.forward(req, `${this.userUrl}/api/v1/profiles/${userId}`, undefined, 'user');
  }

  @Roles('ADMIN')
  @Patch(':userId')
  updateProfile(
    @Req() req: Request,
    @Param('userId', ParseIntPipe) userId: number,
    @Body() body: UpdateProfileDetailsDto,
  ) {
    return this.proxyService.forward(req, `${this.userUrl}/api/v1/profiles/${userId}`, body, 'user');
  }

  @Roles('ADMIN', 'USER')
  @Patch('me')
  updateOwnProfile(@Req() req: Request, @Body() body: UpdateProfileDetailsDto) {
    return this.proxyService.forward(req, `${this.userUrl}/api/v1/profiles/me`, body, 'user');
  }
}
