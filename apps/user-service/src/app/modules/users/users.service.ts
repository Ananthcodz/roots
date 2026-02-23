import { InjectRepository } from '@nestjs/typeorm';
import { User } from '../../../entities/user.entity';
import { Repository } from 'typeorm';
import {
  AllUserDetailsResponseDto,
  UserDetailsResponseDto,
} from '@org/shared-types';
import { UpdateUserDetailsDto } from '../../../dto/updateUserDetails.dto';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>
  ) {}

  /*----------------- METHOD FOR GETTING USER DETAILS OF A USER -------------------*/
  async getUserDetails(userId: number): Promise<UserDetailsResponseDto> {
    const user = await this.userRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }

    return this.toUserDetailsResponse(user);
  }

  /*----------------- METHOD FOR GETTING ALL THE DETAILS OF A USER -------------------*/
  async getAllUserDetails(userId: number): Promise<AllUserDetailsResponseDto> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: ['profile'],
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }

    if (!user.profile) {
      throw new NotFoundException(`User with ID ${userId} has no profile`);
    }

    return this.toAllUserDetailsResponse(user);
  }

  /*----------------- METHOD FOR UPDATING USER DETAILS OF A USER -------------------*/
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

    if (updateUserDetailsDto.emailVerified !== undefined) {
      user.emailVerified = updateUserDetailsDto.emailVerified;
    }

    const updatedUser = await this.userRepository.save(user);
    return this.toUserDetailsResponse(updatedUser);
  }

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
