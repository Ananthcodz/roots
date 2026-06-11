import { Controller, Get } from '@nestjs/common';
import {
  HealthCheck,
  HealthCheckService,
  HttpHealthIndicator,
  MemoryHealthIndicator,
  DiskHealthIndicator,
} from '@nestjs/terminus';
import { ConfigService } from '@nestjs/config';
import { Public } from '../../decorators/public.decorator';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('health')
@Controller({ path: 'health', version: '1' })
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly http: HttpHealthIndicator,
    private readonly memory: MemoryHealthIndicator,
    private readonly disk: DiskHealthIndicator,
    private readonly configService: ConfigService,
  ) {}

  @Public()
  @Get()
  @HealthCheck()
  @ApiOperation({ summary: 'Deep health check for all services and system resources' })
  check() {
    const authUrl = this.configService.getOrThrow<string>('gateway.services.auth');
    const userUrl = this.configService.getOrThrow<string>('gateway.services.user');

    return this.health.check([
      // Downstream service liveness
      () => this.http.pingCheck('auth-service', `${authUrl}/api/v1/health`),
      () => this.http.pingCheck('user-service', `${userUrl}/api/v1/health`),
      // Heap memory < 500 MB
      () => this.memory.checkHeap('memory_heap', 500 * 1024 * 1024),
      // RSS memory < 1 GB
      () => this.memory.checkRSS('memory_rss', 1024 * 1024 * 1024),
      // Disk: at least 5% free space (containerized environments often
      // report >80% baseline usage from the base image alone)
      () =>
        this.disk.checkStorage('disk', {
          thresholdPercent: 0.95,
          path: '/',
        }),
    ]);
  }
}
