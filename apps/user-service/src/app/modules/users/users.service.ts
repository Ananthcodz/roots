import { InjectRepository } from '@nestjs/typeorm';
import { User } from '../../../entities/user.entity';
import { Repository, ILike, Not } from 'typeorm';
import {
  AllUserDetailsResponseDto,
  UserDetailsResponseDto,
  UserSearchQueryDto,
  PaginatedResponseDto,
} from '@org/shared-types';
import { UpdateUserDetailsDto } from '../../../dto/updateUserDetails.dto';
import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { UserStatus } from '../../../dto/updateUserDetails.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  /*----------------- LIST USERS (ADMIN USE) -------------------*/
  async listUsers(
    query: UserSearchQueryDto,
  ): Promise<PaginatedResponseDto<UserDetailsResponseDto>> {
    const where = query.search
      ? [
          {
            firstName: ILike(`%${query.search}%`),
            status: Not(UserStatus.DELETED),
          },
          {
            lastName: ILike(`%${query.search}%`),
            status: Not(UserStatus.DELETED),
          },
          {
            email: ILike(`%${query.search}%`),
            status: Not(UserStatus.DELETED),
          },
        ]
      : { status: Not(UserStatus.DELETED) };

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

  /*----------------- GET USER DETAILS (SAFE ACCESS) -------------------*/
  async getUserDetails(
    requestingUser: { id: number; roles: string[] },
    targetUserId: number,
  ): Promise<UserDetailsResponseDto> {
    const user = await this.userRepository.findOne({
      where: {
        id: targetUserId,
        status: Not(UserStatus.DELETED),
      },
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${targetUserId} not found`);
    }

    const isAdmin = requestingUser.roles.includes('ADMIN');
    const isSelf = requestingUser.id === targetUserId;

    if (!isAdmin && !isSelf) {
      throw new ForbiddenException(
        'You are not authorized to access this user',
      );
    }

    return this.toUserDetailsResponse(user);
  }

  /*----------------- UPDATE USER -------------------*/
  async updateUserDetails(
    requestingUser: { id: number; roles: string[] },
    targetUserId: number,
    dto: UpdateUserDetailsDto,
  ): Promise<UserDetailsResponseDto> {
    const user = await this.userRepository.findOne({
      where: {
        id: targetUserId,
        status: Not(UserStatus.DELETED),
      },
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${targetUserId} not found`);
    }

    const isAdmin = requestingUser.roles.includes('ADMIN');
    const isSelf = requestingUser.id === targetUserId;

    if (!isAdmin && !isSelf) {
      throw new ForbiddenException(
        'You are not authorized to update this user',
      );
    }

    // Update allowed fields
    if (dto.firstName !== undefined) user.firstName = dto.firstName;
    if (dto.lastName !== undefined) user.lastName = dto.lastName;
    if (dto.email !== undefined) user.email = dto.email;
    if (dto.status !== undefined && isAdmin) {
      // Only admin can change status
      user.status = dto.status;
    }
    if (dto.emailVerified !== undefined && isAdmin) {
      user.emailVerified = dto.emailVerified;
    }

    const updatedUser = await this.userRepository.save(user);

    return this.toUserDetailsResponse(updatedUser);
  }

  /*----------------- MAPPERS -------------------*/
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

  private toAllUserDetailsResponse(
    user: User,
  ): AllUserDetailsResponseDto {
    return {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      fullName: user.fullName,
      email: user.email,
      status: user.status,
      emailVerified: user.emailVerified,
      bio: user.profile?.bio,
      location: user.profile?.location,
      photoUrl: user.profile?.photoUrl,
      age: user.profile?.age,
      gender: user.profile?.gender,
      vitalStatus: user.profile?.vitalStatus,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      profileCreatedAt: user.profile?.createdAt,
      profileUpdatedAt: user.profile?.updatedAt,
    };
  }
}
