import {Logger, ValidationPipe, VersioningType} from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app/app.module';
import { TransformInterceptor } from '@org/shared-types';

async function bootstrap() {
   try {
    const app = await NestFactory.create(AppModule);

    const globalPrefix = 'api';
    app.setGlobalPrefix(globalPrefix);

    app.enableVersioning({
      type: VersioningType.URI, // results in /api/v1.. format for all endpoints
      defaultVersion: '1',
   })
    app.enableCors({
      origin: process.env.CORS_ORIGIN || '*',
      credentials: true,
    });

    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
      })
    )

    app.useGlobalInterceptors(new TransformInterceptor());

    const port = process.env.PORT || 3001;

    await app.listen(port);
    Logger.log(`✅ User Service is running on: http://localhost:${port}/${globalPrefix}`);
    Logger.log(`Environment: ${process.env.NODE_ENV || 'development'}`)
    Logger.log(`Health Check: http://localhost:${port}/${globalPrefix}/health`);

  } catch (error) {
    Logger.error('❌ Failed to start application:', error);
    process.exit(1);
  }
}

bootstrap();
