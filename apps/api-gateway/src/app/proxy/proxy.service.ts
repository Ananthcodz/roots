import {
  Injectable,
  Logger,
  BadGatewayException,
  ServiceUnavailableException,
  HttpException,
} from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import { firstValueFrom } from 'rxjs';
import { AxiosRequestConfig, AxiosError } from 'axios';
import { CORRELATION_ID_HEADER } from '../middleware/correlation-id.middleware';
import { CircuitBreaker } from '../circuit-breaker/circuit-breaker';

const RETRY_ATTEMPTS = 2;
const RETRY_BASE_DELAY_MS = 100;

@Injectable()
export class ProxyService {
  private readonly logger = new Logger(ProxyService.name);

  // One circuit breaker per downstream service
  private readonly breakers: Record<string, CircuitBreaker> = {
    auth: new CircuitBreaker('auth-service', 5, 30000),
    user: new CircuitBreaker('user-service', 5, 30000),
  };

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
    serviceName: 'auth' | 'user' = 'user',
  ): Promise<T> {
    const breaker = this.breakers[serviceName];

    return breaker.execute(() =>
      this.forwardWithRetry<T>(req, targetUrl, body),
    );
  }

  private async forwardWithRetry<T>(
    req: Request,
    targetUrl: string,
    body?: any,
    attempt = 0,
  ): Promise<T> {
    try {
      return await this.doRequest<T>(req, targetUrl, body);
    } catch (err) {
      // Don't retry on 4xx client errors — only 5xx / network errors
      if (err instanceof HttpException && err.getStatus() < 500) throw err;
      if (attempt >= RETRY_ATTEMPTS) throw err;

      const delay = RETRY_BASE_DELAY_MS * Math.pow(2, attempt);
      this.logger.warn(
        `Retry ${attempt + 1}/${RETRY_ATTEMPTS} for ${targetUrl} after ${delay}ms`,
      );
      await new Promise((r) => setTimeout(r, delay));
      return this.forwardWithRetry<T>(req, targetUrl, body, attempt + 1);
    }
  }

  private async doRequest<T>(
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
        'content-type': 'application/json',
        [CORRELATION_ID_HEADER]: correlationId,
        ...(user && {
          'x-user-id': String(user.id ?? user.sub),
          'x-user-email': user.email,
          'x-user-roles': JSON.stringify(user.roles),
          'x-internal-secret': this.configService.getOrThrow<string>('gateway.internalSecret'),
        }),
      },
      params: req.query,
    };

    try {
      const response = await firstValueFrom(this.httpService.request<T>(config));
      return response.data;
    } catch (error: unknown) {
      const axiosErr = error as AxiosError;
      this.logger.error(
        { correlationId, targetUrl, status: axiosErr.response?.status },
        `Proxy error: ${axiosErr.message}`,
      );

      if (axiosErr.response) {
        // Forward downstream HTTP errors without leaking internals
        const status = axiosErr.response.status;
        const data = axiosErr.response.data as any;
        throw new HttpException(
          {
            success: false,
            statusCode: status,
            error: data?.error ?? data?.message ?? 'Upstream service error',
          },
          status,
        );
      }

      throw new BadGatewayException('Downstream service unavailable');
    }
  }
}
