import 'dotenv/config';
import { DataSource } from 'typeorm';

import { User } from './entities/user-details.entity';
import { Profile } from './entities/profile.entity';
import { Role } from './entities/user-roles-definitions.entity';
import { UserRole } from './entities/user-roles.entity';

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_NAME || 'roots',
  entities: [User, Profile, Role, UserRole],
  migrations: ['apps/user-service/src/migrations/*.ts'],
  synchronize: false,
  logging: process.env.NODE_ENV !== 'production',
});
