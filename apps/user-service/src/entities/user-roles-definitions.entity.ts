import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity({ schema: 'roots_users', name: 'user_roles_definition' })
export class Role {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'name', unique: true })
  name!: string;

  @Column({ name: 'description', nullable: true })
  description!: string;
}
