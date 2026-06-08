import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';
import { LoggerModule } from 'nestjs-pino';

import { UsersModule } from './modules/users/users.module';
import { ProfilesModule } from './modules/profiles/profiles.module';
import { RolesModule } from './modules/roles/roles.module';
import { HealthController } from './health/health.controller';

import { User } from '../entities/user-details.entity';
import { Profile } from '../entities/profile.entity';
import { Role } from '../entities/user-roles-definitions.entity';
import { UserRole } from '../entities/user-roles.entity';

import { JwtStrategy } from '../strategies/jwt.strategy';
import { validationSchema } from '../config/validation.schema';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', 'apps/user-service/.env'],
      validationSchema,
      validationOptions: { allowUnknown: true, abortEarly: false },
    }),

    LoggerModule.forRootAsync({
      useFactory: (config: ConfigService) => ({
        pinoHttp: {
          level: config.get('NODE_ENV') === 'production' ? 'info' : 'debug',
          transport:
            config.get('NODE_ENV') !== 'production'
              ? { target: 'pino-pretty', options: { colorize: true } }
              : undefined,
          serializers: {
            req: (req: any) => ({
              method: req.method,
              url: req.url,
              correlationId: req.headers?.['x-correlation-id'],
              userId: req.headers?.['x-user-id'],
            }),
            res: (res: any) => ({ statusCode: res.statusCode }),
          },
        },
      }),
      inject: [ConfigService],
    }),

    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get<string>('DB_HOST', 'localhost'),
        port: configService.get<number>('DB_PORT', 5432),
        username: configService.get<string>('DB_USERNAME', 'postgres'),
        password: configService.get<string>('DB_PASSWORD', ''),
        database: configService.get<string>('DB_NAME', 'roots'),
        entities: [User, Profile, Role, UserRole],
        synchronize: false,
        logging: configService.get('NODE_ENV') === 'development',
        // Migrations are run via `pnpm migration:run:user-service` (see data-source.ts), not at app boot
        migrationsRun: false,
        ssl: configService.get('NODE_ENV') === 'production' ? { rejectUnauthorized: false } : false,
        extra: {
          max: 10,
          min: 2,
          idleTimeoutMillis: 30000,
          connectionTimeoutMillis: 5000,
          options: '-c search_path=roots_users,public',
        },
      }),
    }),

    TypeOrmModule.forFeature([User, Profile, Role, UserRole]),

    PassportModule.register({ defaultStrategy: 'jwt' }),

    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.getOrThrow<string>('JWT_SECRET'),
        signOptions: { expiresIn: '15m' },
      }),
    }),

    UsersModule,
    ProfilesModule,
    RolesModule,
  ],
  controllers: [HealthController],
  providers: [JwtStrategy],
})
export class AppModule {}
