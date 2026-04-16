import {
  Controller,
  Get,
  Put,
  HttpCode,
  HttpStatus,
  ParseIntPipe,
  Param,
  UseGuards,
  Body,
  Req,
} from '@nestjs/common';
import { ProfilesService } from './profiles.service';
import { ProfileDetailsResponseDto } from '@org/shared-types';
import { JwtGuard } from '../../../guards/jwt.guard';
import { UpdateProfileDetailsDto } from '../../../dto/updateProfileDetails.dto';

@Controller({ path: 'profiles', version: '1' })
@UseGuards(JwtGuard)
export class ProfilesController {
  constructor(private readonly profilesService: ProfilesService) {}

  /*----------------- ENDPOINT FOR GETTING PROFILE DETAILS OF A USER -------------------*/
  @Get(':userId/profile')
  @HttpCode(HttpStatus.OK)
  async getProfileDetails(
    @Param('userId', ParseIntPipe) userId: number
  ): Promise<ProfileDetailsResponseDto> {
    return this.profilesService.getProfileDetails(userId);
  }

  /*----------------- ENDPOINT FOR UPDATING PROFILE DETAILS OF A USER USING USER ID -------------------*/
  @Put(':userId/profile')
  @HttpCode(HttpStatus.OK)
  async updateProfileDetailsById(
    @Param('userId', ParseIntPipe) userId: number,
    @Body() dto: UpdateProfileDetailsDto
  ): Promise<ProfileDetailsResponseDto> {
    return this.profilesService.updateProfileDetails(userId, dto);
  }

  /*----------------- ENDPOINT FOR UPDATING PROFILE DETAILS OF A USER -------------------*/
  @Put(':me/profile') //User usually update their own profile details => hence, 'me'
  @HttpCode(HttpStatus.OK)
  async updateProfileDetails(
    @Req() req: { user: { id: number } },
    @Body() dto: UpdateProfileDetailsDto
  ): Promise<ProfileDetailsResponseDto> {
    return this.profilesService.updateProfileDetails(req.user.id, dto);
  }
}
