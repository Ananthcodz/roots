import { Injectable, Logger, NestMiddleware } from "@nestjs/common";
import { Request, Response, NextFunction } from "express";
import { CORRELATION_ID_HEADER } from "./correlation-id.middleware";

@Injectable()
export class RequestLoggerMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(req: Request, res: Response, next: NextFunction){
    const {method, originalUrl} = req;
    const correlationId = req.headers[CORRELATION_ID_HEADER];
    const start = Date.now();

    res.on('finish', () => {
      const duration = Date.now() - start;
      this.logger.log(
        `${method} ${originalUrl} ${res.statusCode} ${duration}ms [${correlationId}]`,
      );
    });
  next();
  }
}
