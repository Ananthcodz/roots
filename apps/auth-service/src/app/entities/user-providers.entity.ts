import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  JoinColumn,
} from 'typeorm';
import { User } from './user-details.entity';

@Entity({ schema: 'roots_auth', name: 'oauth_providers' })
export class UserProvider {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id!: number;

  @Column()
  provider!: string;

  @Column({ name: 'provider_uid' })
  providerUid!: string;

  @ManyToOne(() => User, (user) => user.providers, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ name: 'user_id', type: 'bigint' })
  userId!: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
