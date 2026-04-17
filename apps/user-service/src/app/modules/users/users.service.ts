import { InjectRepository } from '@nestjs/typeorm';
import { User } from '../../../entities/user.entity';
import { Repository } from 'typeorm';
import {
  AllUserDetailsResponseDto,
  UserDetailsResponseDto,
  UserSearchQueryDto,
  PaginatedResponseDto,
} from '@org/shared-types';
import { UpdateUserDetailsDto } from '../../../dto/updateUserDetails.dto';
import { Injectable, NotFoundException } from '@nestjs/common';
import { ILike } from 'typeorm';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>
  ) {}

  /*----------------- METHOD FOR LISTING OUT ALL THE USERS WITH FILTERS (ADMINS ONLY) -------------------*/
  async listUsers(
    query: UserSearchQueryDto
  ): Promise<PaginatedResponseDto<UserDetailsResponseDto>> {
    const where = query.search
      ? [
          { firstName: ILike(`%${query.search}%`) },
          { lastName: ILike(`%${query.search}%`) },
          { email: ILike(`%${query.search}%`) },
        ]
      : {};

    const allowedSortFields = ['createdAt', 'email', 'fullName'];
    const sortByInput = query.sortBy ?? 'createdAt';

    const sortBy = allowedSortFields.includes(sortByInput)
      ? sortByInput
      : 'createdAt';

    const order = {
      [sortBy]: (query.order ?? 'desc').toUpperCase(),
    };

    const take = query.limit ?? 20;
    const skip = ((query.page ?? 1) - 1) * take;

    const [users, total] = await this.userRepository.findAndCount({
      where,
      order,
      take,
      skip,
    });

    return {
      data: users.map((u) => this.toUserDetailsResponse(u)),
      meta: {
        page: query.page ?? 1,
        limit: take,
        total,
        totalPages: Math.ceil(total / take),
      },
    };
  }

  /*----------------- METHOD FOR GETTING USER DETAILS OF A USER -------------------*/
  async getUserDetails(userId: number): Promise<UserDetailsResponseDto> {
    const user = await this.userRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }

    return this.toUserDetailsResponse(user);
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
