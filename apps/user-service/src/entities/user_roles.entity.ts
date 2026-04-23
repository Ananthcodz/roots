import {
  Entity,
  PrimaryColumn,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { User } from './user.entity';
import { RoleDefinition } from './user_roles_definition.entity';

@Entity({ schema: 'users', name: 'user_roles' })
export class UserRole {
  @PrimaryColumn({ name: 'user_id' })
  userId!: number;

  @PrimaryColumn({ name: 'role_id' })
  roleId!: number;

  @CreateDateColumn({ name: 'assigned_at' })
  assignedAt!: Date;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @ManyToOne(() => RoleDefinition, { eager: true })
  @JoinColumn({ name: 'role_id' })
  role!: RoleDefinition;
}