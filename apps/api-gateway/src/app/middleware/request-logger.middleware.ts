import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { CORRELATION_ID_HEADER } from './correlation-id.middleware';

@Injectable()
export class RequestLoggerMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction): void {
    const start = Date.now();
    const { method, originalUrl } = req;
    const correlationId = req.headers[CORRELATION_ID_HEADER] as string;

    res.on('finish', () => {
      const duration = Date.now() - start;
      const { statusCode } = res;

      const logPayload = {
        type: 'http',
        method,
        url: originalUrl,
        statusCode,
        durationMs: duration,
        correlationId,
      };

      // Use process.stdout for structured JSON in production; pretty in dev
      if (process.env.NODE_ENV === 'production') {
        process.stdout.write(JSON.stringify(logPayload) + '\n');
      } else {
        const color = statusCode >= 500 ? '\x1b[31m' : statusCode >= 400 ? '\x1b[33m' : '\x1b[32m';
        console.log(
          `${color}${method}\x1b[0m ${originalUrl} ${statusCode} ${duration}ms [${correlationId}]`,
        );
      }
    });

    next();
  }
}
