import { LoggerService } from '@nestjs/common';

export interface LogContext {
  correlationId?: string;
  userId?: number;
  service?: string;
  [key: string]: unknown;
}

export function createLogMessage(
  level: 'info' | 'warn' | 'error' | 'debug',
  message: string,
  context?: LogContext,
): Record<string, unknown> {
  return {
    level,
    message,
    timestamp: new Date().toISOString(),
    ...context,
  };
}
