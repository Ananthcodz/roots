import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { LoggerModule } from 'nestjs-pino';

import { AuthController } from './app.controller';
import { AuthService } from './app.service';
import { EmailModule } from './email/email.module';
import { HealthController } from './health/health.controller';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { JwtStrategy } from './strategies/jwt.strategy';
import { validationSchema } from './config/validation.schema';

import { User } from './entities/user-details.entity';
import { RefreshToken } from './entities/refresh-tokens.entity';
import { PasswordReset } from './entities/password-resets.entity';
import { UserProvider } from './entities/user-providers.entity';
import { UserProfile } from './entities/user-profiles.entity';
import { Role } from './entities/user-roles-definition.entity';
import { UserRole } from './entities/user-roles.entity';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', 'apps/auth-service/.env'],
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
            req: (req: { method: string; url: string; headers?: Record<string, string> }) => ({
              method: req.method,
              url: req.url,
              correlationId: req.headers?.['x-correlation-id'],
            }),
            res: (response: { statusCode: number }) => ({ statusCode: response.statusCode }),
          },
        },
      }),
      inject: [ConfigService],
    }),

    ThrottlerModule.forRoot([
      { name: 'short', ttl: 60000, limit: 30 },
      { name: 'auth', ttl: 900000, limit: 10 },
    ]),

    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get<string>('AUTH_DB_HOST', 'localhost'),
        port: config.get<number>('AUTH_DB_PORT', 5432),
        username: config.get<string>('AUTH_DB_USERNAME', 'postgres'),
        password: config.get<string>('AUTH_DB_PASSWORD', ''),
        database: config.get<string>('AUTH_DB_NAME', 'roots'),
        entities: [User, RefreshToken, PasswordReset, UserProvider, UserProfile, Role, UserRole],
        synchronize: false,
        logging: config.get('NODE_ENV') === 'development',
        // Migrations are run via `pnpm migration:run:auth-service` (see data-source.ts), not at app boot
        migrationsRun: false,
        ssl: config.get('NODE_ENV') === 'production' ? { rejectUnauthorized: false } : false,
        extra: {
          max: 10,
          min: 2,
          idleTimeoutMillis: 30000,
          connectionTimeoutMillis: 5000,
        },
      }),
    }),

    TypeOrmModule.forFeature([User, RefreshToken, PasswordReset, UserProvider, UserProfile, Role, UserRole]),

    PassportModule.register({ defaultStrategy: 'jwt' }),

    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
        signOptions: { expiresIn: '15m' },
      }),
    }),

    ClientsModule.registerAsync([
      {
        name: 'USER_SERVICE',
        inject: [ConfigService],
        useFactory: (config: ConfigService) => ({
          transport: Transport.RMQ,
          options: {
            urls: [config.getOrThrow<string>('RABBITMQ_URL')],
            queue: 'user_service_queue',
            queueOptions: { durable: true },
            socketOptions: { heartbeatIntervalInSeconds: 60 },
          },
        }),
      },
    ]),

    EmailModule,
  ],
  controllers: [AuthController, HealthController],
  providers: [
    AuthService,
    JwtStrategy,
    JwtAuthGuard,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AuthModule {}
