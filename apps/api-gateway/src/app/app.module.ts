import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';

import gatewayConfig from './config/gateway.config';
import jwtConfig from './config/jwt.config';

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
    }),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      useFactory: () => ({
        secret: process.env.JWT_SECRET,
        signOptions: { expiresIn: 604800 },
      }),
    }),
    AuthProxyModule,
    UsersProxyModule,
    ProfilesProxyModule,
    RolesProxyModule,
    HealthModule,
    MetricsModule,
  ],
  providers: [JwtStrategy],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(CorrelationIdMiddleware, RequestLoggerMiddleware)
      .forRoutes('*');
  }
}
