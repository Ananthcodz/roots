import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { UserRole } from '../../../entities/user_roles.entity';
import { RoleDefinition } from '../../../entities/user_roles_definition.entity';

@Injectable()
export class RolesService {
  constructor(
    @InjectRepository(UserRole)
    private userRoleRepo: Repository<UserRole>,

    @InjectRepository(RoleDefinition)
    private roleRepo: Repository<RoleDefinition>,
  ) {}

  async getUserRoles(userId: number): Promise<string[]> {
    const roles = await this.userRoleRepo.find({
      where: { userId },
      relations: ['role'],
    });

    return roles.map((r) => r.role.roleName);
  }

  async assignRole(userId: number, roleName: string) {
    const role = await this.roleRepo.findOne({
      where: { roleName },
    });

    if (!role) {
      throw new NotFoundException(`Role ${roleName} not found`);
    }

    const exists = await this.userRoleRepo.findOne({
      where: {
        userId,
        roleId: role.roleId,
      },
    });

    if (exists) return exists;

    return this.userRoleRepo.save({
      userId,
      roleId: role.roleId,
    });
  }

  async removeRole(userId: number, roleName: string) {
    const role = await this.roleRepo.findOne({
      where: { roleName },
    });

    if (!role) {
      throw new NotFoundException(`Role ${roleName} not found`);
    }

    return this.userRoleRepo.delete({
      userId,
      roleId: role.roleId,
    });
  }

  async getAllRoles() {
    return this.roleRepo.find();
  }
}