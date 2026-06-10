import 'dotenv/config';
import { DataSource } from 'typeorm';

import { User } from './app/entities/user-details.entity';
import { RefreshToken } from './app/entities/refresh-tokens.entity';
import { PasswordReset } from './app/entities/password-resets.entity';
import { UserProvider } from './app/entities/user-providers.entity';
import { UserProfile } from './app/entities/user-profiles.entity';
import { Role } from './app/entities/user-roles-definition.entity';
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
