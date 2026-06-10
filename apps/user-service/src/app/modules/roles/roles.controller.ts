import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  ParseIntPipe,
  UseGuards,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { MessagePattern } from '@nestjs/microservices';

import { RolesService } from './roles.service';
import { JwtGuard } from '../../../guards/jwt.guard';
import { PaginationQueryDto } from '@org/shared-types';

@ApiTags('roles')
@ApiBearerAuth()
@Controller({ path: 'roles', version: '1' })
@UseGuards(JwtGuard)
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

   /*----------------- GET ALL ROLES -------------------*/
  @ApiOperation({ summary: 'List all roles with pagination' })
  @Get()
  getAllRoles(@Query() query: PaginationQueryDto) {
    return this.rolesService.getAllRoles(query);
  }

   /*----------------- GET ROLES OF A USER -------------------*/
  @ApiOperation({ summary: 'Get roles assigned to a specific user' })
  @Get('user/:userId')
  getUserRoles(@Param('userId', ParseIntPipe) userId: number) {
    return this.rolesService.getUserRoles(userId);
  }

   /*----------------- ASSIGN ROLE TO A USER -------------------*/
  @ApiOperation({ summary: 'Assign a role to a user' })
  @Post('user/:userId')
  assignRole(
    @Param('userId', ParseIntPipe) userId: number,
    @Body() body: { roleName: string },
  ) {
    return this.rolesService.assignRole(userId, body.roleName);
  }

   /*----------------- REMOVE A ROLE FOR A USER -------------------*/
  @ApiOperation({ summary: 'Remove a role from a user' })
  @Delete('user/:userId')
  removeRole(
    @Param('userId', ParseIntPipe) userId: number,
    @Body() body: { roleName: string },
  ) {
    return this.rolesService.removeRole(userId, body.roleName);
  }

  /*----------------- RABBITMQ RPC: GET ROLES FOR A USER (called by auth-service) -------------------*/
  @MessagePattern('get_user_roles')
  async getUserRolesRpc(userId: number): Promise<string[]> {
    return this.rolesService.getUserRoles(userId);
  }
}
