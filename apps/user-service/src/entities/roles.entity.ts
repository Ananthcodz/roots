import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity({ schema: 'users', name: 'roles' })
export class Role {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'name', unique: true })
  name!: string;

  @Column({ name: 'description', nullable: true })
  description!: string;
}
