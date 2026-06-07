import {
  Entity,
  Column,
  PrimaryColumn,
  OneToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
} from 'typeorm';
import { User } from './user-details.entity';
import { Gender } from './enum';

@Entity({ schema: 'roots_users', name: 'profiles' })
export class Profile {
  @PrimaryColumn({ name: 'user_id', type: 'bigint' })
  id!: number;

  @OneToOne(() => User, (user) => user.profile, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ name: 'bio', type: 'text', nullable: true })
  bio!: string;

  @Column({ name: 'location', type: 'text', nullable: true })
  location!: string;

  @Column({ name: 'age', type: 'integer', nullable: true })
  age!: number;

  @Column({ name: 'gender', type: 'enum', enum: Gender, nullable: true })
  gender!: Gender;

  @Column({ name: 'photo_url', type: 'text', nullable: true })
  photoUrl!: string;

  @Column({ name: 'vital_status', type: 'text', nullable: true })
  vitalStatus!: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt!: Date | null;
}
