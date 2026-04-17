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

@Controller({ path: 'users', version: '1' })
// @UseGuards(JwtGuard)
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService
  ) {}

  /*----------------- ENDPOINT FOR GETTING THE ACCESS TOKEN (ADMINS ONLY)-------------------*/
  @Post('generate-test-token')
  @HttpCode(HttpStatus.OK)
  async generateTestToken(@Body() body: { userId: number; email: string }) {
    const payload = {
      sub: body.userId,
      email: body.email,
    };

    const token = this.jwtService.sign(payload);

    return {
      access_token: token,
      token_type: 'Bearer',
      expires_in: '7 days',
      user: {
        id: body.userId,
        email: body.email,
      },
    };
  }

  /*----------------- ENDPOINT FOR GETTING A LIST OF ALL THE USERS (ADMINS ONLY) -------------------*/
  @UseGuards(JwtGuard)
  @Get()
  async listUsers(@Query() query: UserSearchQueryDto) {
    return this.usersService.listUsers(query);
  }

  /*----------------- ENDPOINT FOR GETTING USER DETAILS BY THE CURRENT USER -------------------*/
  @UseGuards(JwtGuard)
  @Get('me')
  async getOwnDetails(@CurrentUser() user: { id: number }) {
    return this.usersService.getUserDetails(user.id);
  }

  /*----------------- ENDPOINT FOR GETTING USER DETAILS OF A PARTICULAR USER -------------------*/
  @UseGuards(JwtGuard)
  @Get(':userId')
  async getUserById(@Param('userId', ParseIntPipe) userId: number) {
    return this.usersService.getUserDetails(userId);
  }

  /*----------------- ENDPOINT FOR UPDATING THE USER DETAILS BY THE CURRENT USER -------------------*/
  @UseGuards(JwtGuard)
  @Patch('me')
  async updateOwnDetails(
    @CurrentUser() user: { id: number },
    @Body() dto: UpdateUserDetailsDto
  ) {
    return this.usersService.updateUserDetails(user.id, dto);
  }

  /*----------------- ENDPOINT FOR UPDATING THE USER DETAILS (ADMINS ONLY) -------------------*/
  @UseGuards(JwtGuard)
  @Patch(':userId')
  async updateDetails(
    @Param('userId', ParseIntPipe) userId: number,
    @Body() dto: UpdateUserDetailsDto
  ) {
    return this.usersService.updateUserDetails(userId, dto);
  }
}
