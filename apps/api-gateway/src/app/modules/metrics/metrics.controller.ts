import { Controller, Get } from '@nestjs/common';
import { Public } from '../../decorators/public.decorator';

// Placeholder — wire up @willsoto/nestjs-prometheus when ready
@Controller({ path: 'metrics', version: '1' })
export class MetricsController {
  @Public()
  @Get()
  getMetrics() {
    return { message: 'Metrics endpoint — connect Prometheus here' };
  }
}
