import { NestFactory } from '@nestjs/core';
import { Logger as NestLogger, ValidationPipe, VersioningType } from '@nestjs/common';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Logger } from 'nestjs-pino';

import { AuthModule } from './app/app.module';
import { HttpExceptionFilter } from '@org/shared-types';

async function bootstrap() {
  try {
    // bufferLogs: false so TypeORM connection retries and startup errors
    // print immediately, instead of being buffered until useLogger() runs
    // (which never happens if create() itself hangs or rejects)
    const app = await NestFactory.create(AuthModule, { bufferLogs: false });

    // Use pino logger
    app.useLogger(app.get(Logger));

    // Also connect as RabbitMQ microservice to receive events (e.g. user_roles_changed)
    const rabbitmqUrl = process.env.RABBITMQ_URL ?? 'amqp://guest:guest@localhost:5672';
    app.connectMicroservice<MicroserviceOptions>({
      transport: Transport.RMQ,
      options: {
        urls: [rabbitmqUrl],
        queue: 'auth_service_queue',
        queueOptions: { durable: true },
      },
    });

    app.setGlobalPrefix('api');
    app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' }); // VersioningType.URI = 1

    const corsOrigin = process.env.CORS_ORIGIN ?? 'http://localhost:5173';
    app.enableCors({
      origin: corsOrigin === '*' && process.env.NODE_ENV === 'production'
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

    // Swagger
    if (process.env.NODE_ENV !== 'production') {
      const doc = new DocumentBuilder()
        .setTitle('Roots — Auth Service')
        .setDescription('Authentication, sessions, and token management')
        .setVersion('1.0')
        .addBearerAuth()
        .build();
      SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, doc));
    }

    await app.startAllMicroservices();

    const port = process.env.AUTH_PORT ?? process.env.PORT ?? 3002;
    await app.listen(port);

    app.get(Logger).log(`Auth Service running on port ${port}`);
  } catch (error) {
    NestLogger.error('Failed to start Auth Service:', error);
    process.exit(1);
  }
}

bootstrap();
