import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';

import { RolesService } from './roles.service';
import { JwtGuard } from '../../../guards/jwt.guard';

@Controller({ path: 'roles', version: '1' })
@UseGuards(JwtGuard)
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Get()
  getAllRoles() {
    return this.rolesService.getAllRoles();
  }

  @Get('user/:userId')
  getUserRoles(@Param('userId', ParseIntPipe) userId: number) {
    return this.rolesService.getUserRoles(userId);
  }

  @Post('user/:userId')
  assignRole(
    @Param('userId', ParseIntPipe) userId: number,
    @Body() body: { roleName: string },
  ) {
    return this.rolesService.assignRole(userId, body.roleName);
  }

  @Delete('user/:userId')
  removeRole(
    @Param('userId', ParseIntPipe) userId: number,
    @Body() body: { roleName: string },
  ) {
    return this.rolesService.removeRole(userId, body.roleName);
  }
}
