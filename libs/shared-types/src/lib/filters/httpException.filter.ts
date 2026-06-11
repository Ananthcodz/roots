import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status = exception.getStatus();
    const exceptionResponse = exception.getResponse();

    let errorMessage: string;

    if (typeof exceptionResponse === 'string') {
      errorMessage = exceptionResponse;
    } else if (typeof exceptionResponse === 'object') {
      const responseObj = exceptionResponse as any;
      const message = responseObj.message;

      if (Array.isArray(message)) {
        errorMessage = message.join(', ');
      } else if (message) {
        errorMessage = message;
      } else if (responseObj.error && typeof responseObj.error === 'object') {
        // Terminus health check failure shape: { status, info, error, details }
        errorMessage = Object.entries(responseObj.error)
          .map(([key, value]: [string, any]) => `${key}: ${value?.message ?? JSON.stringify(value)}`)
          .join('; ');
      } else {
        errorMessage = 'Unexpected error';
      }
    } else {
      errorMessage = 'Unexpected error';
    }

    response.status(status).json({
      success: false,
      statusCode: status,
      error: errorMessage,
      timestamp: new Date().toISOString(),
      path: request.url,
    });
  }
}
