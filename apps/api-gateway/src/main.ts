import { Logger, ValidationPipe, VersioningType } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app/app.module';
import { TransformInterceptor, HttpExceptionFilter } from '@org/shared-types';
import { CorrelationIdMiddleware } from './app/middleware/correlation-id.middleware';
import helmet from 'helmet';
import compression from 'compression';

async function bootstrap() {
  try {
    const app = await NestFactory.create(AppModule);

    // Security
    app.use(helmet());
    app.use(compression());

    app.enableCors({
      origin: process.env.CORS_ORIGIN || '*',
      credentials: true,
    });

    // Versioning — matches services /api/v1/...
    app.setGlobalPrefix('api');
    app.enableVersioning({
      type: VersioningType.URI,
      defaultVersion: '1',
    });

    // Global pipeline
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
      }),
    );

    app.useGlobalFilters(new HttpExceptionFilter());
    app.useGlobalInterceptors(new TransformInterceptor());

    const port = process.env.PORT || 3000;
    await app.listen(port);

    Logger.log(`API Gateway running on: http://localhost:${port}/api`);
    Logger.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
    Logger.log(`Health: http://localhost:${port}/api/v1/health`);
  } catch (error) {
    Logger.error('❌ Failed to start API Gateway:', error);
    process.exit(1);
  }
}

bootstrap();
