import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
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
import { RolesService } from '../roles/roles.service';

@UseGuards(JwtGuard, RolesGuard)
@Controller({ path: 'users', version: '1' })
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly rolesService: RolesService,
  ) {}

  /*----------------- GENERATE TOKEN (ADMIN ONLY) -------------------*/
  @Roles(UserRoles.ADMIN)
  @Post('generate-test-token')
  @HttpCode(HttpStatus.OK)
  async generateTestToken(
    @CurrentUser() user: { id: number; email: string },
  ) {
    const roles = await this.rolesService.getUserRoles(user.id);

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

  /*----------------- UPDATE USER BY ID -------------------*/
  @Roles(UserRoles.ADMIN, UserRoles.USER)
  @Patch(':userId')
  async updateDetails(
    @CurrentUser() user: { id: number; roles: string[] },
    @Param('userId', ParseIntPipe) userId: number,
    @Body() dto: UpdateUserDetailsDto,
  ) {
    return this.usersService.updateUserDetails(user, userId, dto);
  }
}
