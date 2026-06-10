import { Logger, ValidationPipe, VersioningType } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Logger as PinoLogger } from 'nestjs-pino';

import { AppModule } from './app/app.module';
import { TransformInterceptor, HttpExceptionFilter } from '@org/shared-types';

async function bootstrap() {
  try {
    // bufferLogs: false so TypeORM connection retries and startup errors
    // print immediately, instead of being buffered until useLogger() runs
    // (which never happens if create() itself hangs or rejects)
    const app = await NestFactory.create(AppModule, { bufferLogs: false });

    app.useLogger(app.get(PinoLogger));

    // Also connect as RabbitMQ microservice to handle RPC from auth-service
    const rabbitmqUrl = process.env.RABBITMQ_URL ?? 'amqp://guest:guest@localhost:5672';
    app.connectMicroservice<MicroserviceOptions>({
      transport: Transport.RMQ,
      options: {
        urls: [rabbitmqUrl],
        queue: 'user_service_queue',
        queueOptions: { durable: true },
      },
    });

    app.setGlobalPrefix('api');
    app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });

    const corsOrigin = process.env.CORS_ORIGIN ?? 'http://localhost:5173';
    app.enableCors({
      origin:
        corsOrigin === '*' && process.env.NODE_ENV === 'production'
          ? false
          : corsOrigin.split(',').map((o) => o.trim()),
      credentials: true,
    });

    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
      }),
    );

    app.useGlobalFilters(new HttpExceptionFilter());
    app.useGlobalInterceptors(new TransformInterceptor());

    // Swagger (dev only)
    if (process.env.NODE_ENV !== 'production') {
      const doc = new DocumentBuilder()
        .setTitle('Roots — User Service')
        .setDescription('User management, profiles, and role assignment')
        .setVersion('1.0')
        .addBearerAuth()
        .build();
      SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, doc));
    }

    await app.startAllMicroservices();

    const port = process.env.USER_PORT ?? process.env.PORT ?? 3001;
    await app.listen(port);

    app.get(PinoLogger).log(`User Service running on port ${port}`);
  } catch (error) {
    Logger.error('Failed to start User Service:', error);
    process.exit(1);
  }
}

bootstrap();
