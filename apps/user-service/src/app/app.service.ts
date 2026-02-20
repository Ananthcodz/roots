import {
  Injectable,
  NotFoundException,
  // BadRequestException,
  // InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { User } from '../entities/user.entity';
import { UserProfile } from '../entities/profile.entity';
import { UpdateUserProfileDetailsDto } from '../dto/updateUserProfileDetails.dto';
import { UpdateUserDetailsDto } from '../dto/updateUserDetails.dto';
import {
  AllUserDetailsResponseDto,
  UserDetailsResponseDto,
  UserProfileDetailsResponseDto,
  PhotoUploadResponseDto,
} from '@org/shared-types';
// import * as sharp from 'sharp';
// import * as path from 'path';
// import * as fs from 'fs/promises';

@Injectable()
export class AppService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(UserProfile)
    private userProfileRepository: Repository<UserProfile>
  ) {}

  /*----------------- THUNK FOR GETTING PRIMARY DETAILS OF A USER -------------------*/
  async getUserDetailsOrNull(userId: number): Promise<User | null> {
    return this.userRepository.findOne({ where: { id: userId } });
  }

  /*----------------- THUNK FOR GETTING PROFILE DETAILS OF A USER -------------------*/
  async getUserProfileDetailsOrNull(
    userId: number
  ): Promise<UserProfile | null> {
    return this.userProfileRepository.findOne({ where: { id: userId } });
  }

  /*----------------- THUNK FOR GETTING PRIMARY DETAILS OF A USER -------------------*/
  async getUserDetails(userId: number): Promise<UserDetailsResponseDto> {
    const user = await this.userRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }
    return this.toUserDetailsResponse(user);
  }

  /*----------------- THUNK FOR GETTING PROFILE DETAILS OF A USER -------------------*/
  async getUserProfileDetails(userId: number): Promise<UserProfileDetailsResponseDto> {
    const profile = await this.userProfileRepository.findOne({
      where: { id: userId },
    });

    if (!profile) {
      throw new NotFoundException(
        `User Profile with User ID ${userId} not found`
      );
    }
    return this.toUserProfileDetailsResponse(profile);
  }

  /*----------------- THUNK FOR GETTING ALL THE COMBINED DETAILS OF A USER -------------------*/
  async getAllUserDetails(userId: number): Promise<AllUserDetailsResponseDto> {
    const allUserDetails = await this.userRepository.findOne({
      where: { id: userId },
      relations: ['profile'],
    });

    if (!allUserDetails) {
      throw new NotFoundException(`User with the ID ${userId} not found`);
    }

    if (!allUserDetails.profile) {
      throw new NotFoundException(
        `User Profile with the User ID ${userId} not found`
      );
    }

    return this.toAllUserDetailsResponse(allUserDetails);
  }

  /*----------------- THUNK TO UPDATE PRIMARY DETAILS OF A USER -------------------*/
  async updateUserDetails(
    userId: number,
    updateUserDetailsDto: UpdateUserDetailsDto
  ): Promise<UserDetailsResponseDto> {
    const user = await this.userRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }

    if (updateUserDetailsDto.firstName !== undefined) {
      user.firstName = updateUserDetailsDto.firstName;
    }

    if (updateUserDetailsDto.lastName !== undefined) {
      user.lastName = updateUserDetailsDto.lastName;
    }

    if (updateUserDetailsDto.email !== undefined) {
      user.email = updateUserDetailsDto.email;
    }

    if (updateUserDetailsDto.status !== undefined) {
      user.status = updateUserDetailsDto.status;
    }

    if (updateUserDetailsDto.emailVerified != undefined) {
      user.emailVerified = updateUserDetailsDto.emailVerified;
    }

    const updatedUserDetails = await this.userRepository.save(user);
    return this.toUserDetailsResponse(updatedUserDetails);
  }

  /*----------------- THUNK TO UPDATE PROFILE DETAILS OF A USER -------------------*/
  async updateUserProfileDetails(
    userId: number,
    updatedUserProfileDetailsDto: UpdateUserProfileDetailsDto
  ): Promise<UserProfileDetailsResponseDto> {
    const profile = await this.userProfileRepository.findOne({
      where: { id: userId },
    });

    if (!profile) {
      throw new NotFoundException(
        `User Profile with the User ID ${userId} not found`
      );
    }

    if (updatedUserProfileDetailsDto.bio !== undefined) {
      profile.bio = updatedUserProfileDetailsDto.bio;
    }

    if (updatedUserProfileDetailsDto.age !== undefined) {
      profile.age = updatedUserProfileDetailsDto.age;
    }

    if (updatedUserProfileDetailsDto.gender !== undefined) {
      profile.gender = updatedUserProfileDetailsDto.gender;
    }

    if (updatedUserProfileDetailsDto.location !== undefined) {
      profile.location = updatedUserProfileDetailsDto.location;
    }

    if (updatedUserProfileDetailsDto.photoUrl !== undefined) {
      profile.photoUrl = updatedUserProfileDetailsDto.photoUrl;
    }

    if (updatedUserProfileDetailsDto.vitalStatus !== undefined) {
      profile.vitalStatus = updatedUserProfileDetailsDto.vitalStatus;
    }

    const updatedUserProfileDetails = await this.userProfileRepository.save(
      profile
    );
    return this.toUserProfileDetailsResponse(updatedUserProfileDetails);
  }

  /*----------------- THUNK TO SAVE THE UPLOADED OF A USER -------------------*/
  // async uploadProfilePhoto() {}

  /*------------------------- RESPONSE STRUCTURES ----------------------------*/
  private toUserDetailsResponse(user: User): UserDetailsResponseDto {
    return {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      fullName: user.fullName,
      email: user.email,
      status: user.status,
      emailVerified: user.emailVerified,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  private toUserProfileDetailsResponse(
    userProfile: UserProfile
  ): UserProfileDetailsResponseDto {
    return {
      id: userProfile.id,
      bio: userProfile.bio,
      location: userProfile.location,
      photoUrl: userProfile.photoUrl,
      age: userProfile.age,
      gender: userProfile.gender,
      vitalStatus: userProfile.vitalStatus,
      createdAt: userProfile.createdAt,
      updatedAt: userProfile.updatedAt,
    };
  }

  private toAllUserDetailsResponse(user: User): AllUserDetailsResponseDto {
    return {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      fullName: user.fullName,
      email: user.email,
      status: user.status,
      emailVerified: user.emailVerified,
      bio: user.profile.bio,
      location: user.profile.location,
      photoUrl: user.profile.photoUrl,
      age: user.profile.age,
      gender: user.profile.gender,
      vitalStatus: user.profile.vitalStatus,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      profileCreatedAt: user.profile.createdAt,
      profileUpdatedAt: user.profile.updatedAt,
    };
  }
}
