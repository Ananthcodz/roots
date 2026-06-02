import 'dotenv/config';
import { DataSource } from 'typeorm';

import { User } from './app/entities/user.entity';
import { RefreshToken } from './app/entities/refresh-token.entity';
import { PasswordReset } from './app/entities/password-reset.entity';
import { UserProvider } from './app/entities/user-provider.entity';
import { UserProfile } from './app/entities/user-profile.entity';
import { Role } from './app/entities/roles.entity';
import { UserRole } from './app/entities/user-roles.entity';

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.AUTH_DB_HOST || 'localhost',
  port: parseInt(process.env.AUTH_DB_PORT || '5432', 10),
  username: process.env.AUTH_DB_USERNAME || 'postgres',
  password: process.env.AUTH_DB_PASSWORD || 'postgres',
  database: process.env.AUTH_DB_NAME || 'roots',
  entities: [User, RefreshToken, PasswordReset, UserProvider, UserProfile, Role, UserRole],
  migrations: ['apps/auth-service/src/migrations/*.ts'],
  synchronize: false,
  logging: process.env.NODE_ENV !== 'production',
});
