import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  UseGuards,
  Query,
} from '@nestjs/common';

import { UsersService } from './users.service';
import { UpdateUserDetailsDto } from '../../../dto/updateUserDetails.dto';
import { UserSearchQueryDto } from '@org/shared-types';

import { JwtGuard } from '../../../guards/jwt.guard';
import { JwtService } from '@nestjs/jwt';
import { CurrentUser } from '@org/shared-types';

import { RolesGuard } from '../../../guards/roles.guards';
import { Roles } from '../../../decorators/roles.decorator';
import { UserRoles } from '../../../entities/enum';

@UseGuards(JwtGuard, RolesGuard)
@Controller({ path: 'users', version: '1' })
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
  ) {}

  /*----------------- LIST USERS (ADMIN ONLY) -------------------*/
  @Roles(UserRoles.ADMIN)
  @Get()
  async listUsers(@Query() query: UserSearchQueryDto) {
    return this.usersService.listUsers(query);
  }

  /*----------------- GET OWN DETAILS -------------------*/
  @Roles(UserRoles.ADMIN, UserRoles.USER)
  @Get('me')
  async getOwnDetails(
    @CurrentUser() user: { id: number; roles: string[] },
  ) {
    return this.usersService.getUserDetails(user, user.id);
  }

  /*----------------- GET USER BY ID -------------------*/
  @Roles(UserRoles.ADMIN, UserRoles.USER)
  @Get(':userId')
  async getUserById(
    @CurrentUser() user: { id: number; roles: string[] },
    @Param('userId', ParseIntPipe) userId: number,
  ) {
    return this.usersService.getUserDetails(user, userId);
  }

  /*----------------- UPDATE OWN DETAILS -------------------*/
  @Roles(UserRoles.ADMIN, UserRoles.USER)
  @Patch('me')
  async updateOwnDetails(
    @CurrentUser() user: { id: number; roles: string[] },
    @Body() dto: UpdateUserDetailsDto,
  ) {
    return this.usersService.updateUserDetails(user, user.id, dto);
  }

  /*----------------- UPDATE USER BY ID (ADMIN ONLY) -------------------*/
  @Roles(UserRoles.ADMIN)
  @Patch(':userId')
  async updateDetails(
    @CurrentUser() user: { id: number; roles: string[] },
    @Param('userId', ParseIntPipe) userId: number,
    @Body() dto: UpdateUserDetailsDto,
  ) {
    return this.usersService.updateUserDetails(user, userId, dto);
  }
}
