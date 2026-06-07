import { Injectable, NotFoundException, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ClientProxy, MessagePattern } from '@nestjs/microservices';

import { UserRole } from '../../../entities/user-roles.entity';
import { Role } from '../../../entities/user-roles-definitions.entity';
import { PaginationQueryDto, PaginatedResponseDto } from '@org/shared-types';

@Injectable()
export class RolesService {
  constructor(
    @InjectRepository(UserRole)
    private userRoleRepo: Repository<UserRole>,

    @InjectRepository(Role)
    private roleRepo: Repository<Role>,

    @Inject('AUTH_SERVICE')
    private readonly authClient: ClientProxy,
  ) {}

  // RabbitMQ RPC — called by auth-service to fetch user roles
  @MessagePattern('get_user_roles')
  async getUserRolesRpc(userId: number): Promise<string[]> {
    return this.getUserRoles(userId);
  }

  async getUserRoles(userId: number): Promise<string[]> {
    const roles = await this.userRoleRepo.find({
      where: { userId },
      relations: ['role'],
    });
    return roles.map((r) => r.role.name);
  }

  async assignRole(userId: number, roleName: string) {
    const role = await this.roleRepo.findOne({ where: { name: roleName } });
    if (!role) throw new NotFoundException(`Role '${roleName}' not found`);

    const exists = await this.userRoleRepo.findOne({
      where: { userId, roleId: role.id },
    });
    if (exists) return exists;

    const result = await this.userRoleRepo.save({ userId, roleId: role.id });

    // Notify auth-service to invalidate sessions (role change)
    this.authClient.emit('user_roles_changed', { userId });

    return result;
  }

  async removeRole(userId: number, roleName: string) {
    const role = await this.roleRepo.findOne({ where: { name: roleName } });
    if (!role) throw new NotFoundException(`Role '${roleName}' not found`);

    const result = await this.userRoleRepo.delete({ userId, roleId: role.id });

    // Notify auth-service to invalidate sessions (role change)
    this.authClient.emit('user_roles_changed', { userId });

    return result;
  }

  async getAllRoles(query: PaginationQueryDto): Promise<PaginatedResponseDto<Role>> {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 100);
    const skip = (page - 1) * limit;

    const [roles, total] = await this.roleRepo.findAndCount({ skip, take: limit });

    return {
      data: roles,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }
}
