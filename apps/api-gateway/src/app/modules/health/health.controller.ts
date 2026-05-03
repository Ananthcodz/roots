import { Controller, Get } from '@nestjs/common';
import {
  HealthCheck,
  HealthCheckService,
  HttpHealthIndicator,
} from '@nestjs/terminus';
import { ConfigService } from '@nestjs/config';
import { Public } from '../../decorators/public.decorator';

@Controller({ path: 'health', version: '1' })
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly http: HttpHealthIndicator,
    private readonly configService: ConfigService,
  ) {}

  @Public()
  @Get()
  @HealthCheck()
  check() {
    const authUrl = this.configService.getOrThrow<string>('gateway.services.auth');
    const userUrl = this.configService.getOrThrow<string>('gateway.services.user');

    return this.health.check([
      () => this.http.pingCheck('auth-service', `${authUrl}/api/health`),
      () => this.http.pingCheck('user-service', `${userUrl}/api/health`),
    ]);
  }
}
