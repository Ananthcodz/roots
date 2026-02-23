import { InjectRepository } from '@nestjs/typeorm';
import { Profile } from '../../../entities/profile.entity';
import { Repository } from 'typeorm';
import { ProfileDetailsResponseDto } from '@org/shared-types';
import { NotFoundError } from 'rxjs';
import { Injectable, NotFoundException } from '@nestjs/common';
import { UpdateProfileDetailsDto } from '../../../dto/updateProfileDetails.dto';

@Injectable()
export class ProfilesService {
  constructor(
    @InjectRepository(Profile)
    private profilesRepository: Repository<Profile>
  ) {}

  /*----------------- METHOD FOR GETTING PROFILE DETAILS OF A USER -------------------*/
  async getProfileDetails(userId: number): Promise<ProfileDetailsResponseDto> {
    const profile = await this.profilesRepository.findOne({
      where: { id: userId },
    });

    if (!profile) {
      throw new NotFoundException(
        `Profile for the user ${userId} is not found`
      );
    }

    return this.toProfileDetailsResponse(profile);
  }

  /*----------------- METHOD FOR UPDATING PROFILE DETAILS OF A USER -------------------*/
  async updateProfileDetails(
    userId: number,
    updateProfileDetailsDto: UpdateProfileDetailsDto
  ): Promise<ProfileDetailsResponseDto> {
    const profile = await this.profilesRepository.findOne({
      where: { id: userId },
    });

    if (!profile) {
      throw new NotFoundException(
        `Profile for the user ${userId} is not found`
      );
    }

    if (updateProfileDetailsDto.age !== undefined) {
      profile.age = updateProfileDetailsDto.age;
    }

    if (updateProfileDetailsDto.bio !== undefined) {
      profile.bio = updateProfileDetailsDto.bio;
    }

    if (updateProfileDetailsDto.gender !== undefined) {
      profile.gender = updateProfileDetailsDto.gender;
    }

    if (updateProfileDetailsDto.location !== undefined) {
      profile.location = updateProfileDetailsDto.location;
    }

    if (updateProfileDetailsDto.photoUrl !== undefined) {
      profile.photoUrl = updateProfileDetailsDto.photoUrl;
    }

    if (updateProfileDetailsDto.vitalStatus !== undefined) {
      profile.vitalStatus = updateProfileDetailsDto.vitalStatus;
    }

    const updatedProfile = await this.profilesRepository.save(profile);
    return this.toProfileDetailsResponse(updatedProfile);
  }

  private toProfileDetailsResponse(
    profile: Profile
  ): ProfileDetailsResponseDto {
    return {
      id: profile.id,
      bio: profile.bio,
      location: profile.location,
      photoUrl: profile.photoUrl,
      age: profile.age,
      gender: profile.gender,
      vitalStatus: profile.vitalStatus,
      createdAt: profile.createdAt,
      updatedAt: profile.updatedAt,
    };
  }
}
