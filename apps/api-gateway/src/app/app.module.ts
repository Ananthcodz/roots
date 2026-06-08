import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { LoggerModule } from 'nestjs-pino';

import gatewayConfig from './config/gateway.config';
import jwtConfig from './config/jwt.config';
import { validationSchema } from './config/validation.schema';

import { JwtStrategy } from './strategies/jwt.strategy';
import { CorrelationIdMiddleware } from './middleware/correlation-id.middleware';
import { RequestLoggerMiddleware } from './middleware/request-logger.middleware';

import { AuthProxyModule } from './modules/auth/auth-proxy.module';
import { UsersProxyModule } from './modules/users/users-proxy.module';
import { ProfilesProxyModule } from './modules/profiles/profiles-proxy.module';
import { RolesProxyModule } from './modules/roles/roles-proxy.module';
import { HealthModule } from './modules/health/health.module';
import { MetricsModule } from './modules/metrics/metrics.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [gatewayConfig, jwtConfig],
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
            }),
            res: (res: any) => ({ statusCode: res.statusCode }),
          },
        },
      }),
      inject: [ConfigService],
    }),

    ThrottlerModule.forRoot([
      { name: 'global', ttl: 60000, limit: 120 },
    ]),

    PassportModule.register({ defaultStrategy: 'jwt' }),

    JwtModule.registerAsync({
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
        signOptions: { expiresIn: '15m' },
      }),
      inject: [ConfigService],
    }),

    AuthProxyModule,
    UsersProxyModule,
    ProfilesProxyModule,
    RolesProxyModule,
    HealthModule,
    MetricsModule,
  ],
  providers: [
    JwtStrategy,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(CorrelationIdMiddleware, RequestLoggerMiddleware)
      .forRoutes('*');
  }
}
