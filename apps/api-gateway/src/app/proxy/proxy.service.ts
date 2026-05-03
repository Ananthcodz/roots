import {
  Injectable,
  Logger,
  BadGatewayException,
} from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import { firstValueFrom } from 'rxjs';
import { AxiosRequestConfig } from 'axios';
import { CORRELATION_ID_HEADER } from '../middleware/correlation-id.middleware';

@Injectable()
export class ProxyService {
  private readonly logger = new Logger(ProxyService.name);

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {}

  get serviceUrls() {
    return {
      auth: this.configService.getOrThrow<string>('gateway.services.auth'),
      user: this.configService.getOrThrow<string>('gateway.services.user'),
    };
  }

  async forward<T = any>(
    req: Request,
    targetUrl: string,
    body?: any,
  ): Promise<T> {
    const correlationId = req.headers[CORRELATION_ID_HEADER] as string;
    const user = (req as any).user;

    const config: AxiosRequestConfig = {
      method: req.method as any,
      url: targetUrl,
      data: body ?? req.body,
      headers: {
        'Content-Type': 'application/json',
        // Propagate correlation ID to downstream services
        [CORRELATION_ID_HEADER]: correlationId,
        // Forward decoded user info — services trust these headers
        ...(user && {
          'x-user-id': String(user.id),
          'x-user-email': user.email,
          'x-user-roles': JSON.stringify(user.roles),
          // Internal secret so services know request came from gateway
          'x-internal-secret': this.configService.getOrThrow<string>(
            'gateway.internalSecret',
          ),
        }),
      },
      params: req.query,
    };

    try {
      const response = await firstValueFrom(
        this.httpService.request<T>(config),
      );
      return response.data;
    } catch (error: any) {
      this.logger.error(
        `Proxy error → ${targetUrl}: ${error?.message}`,
        error?.response?.data,
      );
      // Forward the original error status if available
      if (error?.response) {
        throw Object.assign(new BadGatewayException(), {
          response: error.response.data,
          status: error.response.status,
        });
      }
      throw new BadGatewayException('Downstream service unavailable');
    }
  }
}
