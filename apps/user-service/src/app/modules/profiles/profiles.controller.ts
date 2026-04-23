import {
  Controller,
  Get,
  Patch,
  ParseIntPipe,
  Param,
  UseGuards,
  Body,
} from '@nestjs/common';
import { ProfilesService } from './profiles.service';
import { JwtGuard } from '../../../guards/jwt.guard';
import { UpdateProfileDetailsDto } from '../../../dto/updateProfileDetails.dto';
import { CurrentUser } from '@org/shared-types';

@Controller({ path: 'profiles', version: '1' })
@UseGuards(JwtGuard)
export class ProfilesController {
  constructor(private readonly profilesService: ProfilesService) {}

  /*----------------- ENDPOINT FOR GETTING PROFILE DETAILS OF THE CURRENT USER -------------------*/
  @Get('me')
  async getOwnProfile(@CurrentUser() user: { id: number }) {
    return this.profilesService.getProfileDetails(user.id);
  }

  /*----------------- ENDPOINT FOR GETTING PROFILE DETAILS OF A PARTICULAR USER -------------------*/
  @Get(':userId')
  async getUserProfile(@Param('userId', ParseIntPipe) userId: number) {
    return this.profilesService.getProfileDetails(userId);
  }

  /*----------------- ENDPOINT FOR UPDATING PROFILE DETAILS OF A USER (ADMINS ONLY) -------------------*/
  @Patch(':userId')
  async updateProfile(
    @Param('userId', ParseIntPipe) userId: number,
    @Body() dto: UpdateProfileDetailsDto,
  ) {
    return this.profilesService.updateProfileDetails(userId, dto);
  }

  /*----------------- ENDPOINT FOR UPDATING PROFILE DETAILS OF THE CURRENT USER -------------------*/
  @Patch('me')
  async updateOwnProfile(
    @CurrentUser() user: { id: number },
    @Body() dto: UpdateProfileDetailsDto,
  ) {
    return this.profilesService.updateProfileDetails(user.id, dto);
  }
}
