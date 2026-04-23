import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity({ schema: 'users', name: 'user_roles_definition' })
export class RoleDefinition {
  @PrimaryGeneratedColumn({ name: 'role_id' })
  roleId!: number;

  @Column({ name: 'role_name', unique: true })
  roleName!: string;

  @Column({ name: 'role_description', nullable: true })
  roleDescription!: string;
}