import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

@ApiTags('health')
@Controller({ path: 'health', version: '1' })
export class HealthController {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  @Get()
  @ApiOperation({ summary: 'Liveness and database connectivity check' })
  async check() {
    const dbStatus = this.dataSource.isInitialized ? 'up' : 'down';
    return {
      status: dbStatus === 'up' ? 'ok' : 'error',
      info: {
        database: { status: dbStatus },
      },
    };
  }
}
