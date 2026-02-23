import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { UpdateUserDetailsDto } from '../../../dto/updateUserDetails.dto';
import {
  AllUserDetailsResponseDto,
  UserDetailsResponseDto,
} from '@org/shared-types';
import { JwtGuard } from '../../../guards/jwt.guard';

@Controller('users')
@UseGuards(JwtGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  /*----------------- ENDPOINT FOR GETTING USER DETAILS OF A USER -------------------*/
  @Get(':userId')
  @HttpCode(HttpStatus.OK)
  async getUserDetails(
    @Param('userId', ParseIntPipe) userId: number
  ): Promise<UserDetailsResponseDto> {
    return this.usersService.getUserDetails(userId);
  }

  /*----------------- ENDPOINT FOR GETTING ALL THE USER DETAILS OF A USER -------------------*/
  @Get(':userId/full')
  @HttpCode(HttpStatus.OK)
  async getAllUserDetails(
    @Param('userId', ParseIntPipe) userId: number
  ): Promise<AllUserDetailsResponseDto> {
    return this.usersService.getAllUserDetails(userId);
  }

  /*----------------- ENDPOINT FOR UPDATING THE USER DETAILS OF A USER -------------------*/
  @Put('me') //User usually update their own user details => hence, 'me'
  @HttpCode(HttpStatus.OK)
  async updateUserDetails(
    @Req() req: { user: { id: number } },
    @Body() dto: UpdateUserDetailsDto
  ): Promise<UserDetailsResponseDto> {
    return this.usersService.updateUserDetails(req.user.id, dto);
  }
}
