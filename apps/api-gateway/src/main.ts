import { NestFactory } from '@nestjs/core';
import { Logger, ValidationPipe, VersioningType } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Logger as PinoLogger } from 'nestjs-pino';
import helmet from 'helmet';
import compression from 'compression';

import { AppModule } from './app/app.module';
import { TransformInterceptor, HttpExceptionFilter } from '@org/shared-types';

async function bootstrap() {
  try {
    // bufferLogs: false so startup errors print immediately, instead of
    // being buffered until useLogger() runs (which never happens if
    // create() itself hangs or rejects)
    const app = await NestFactory.create(AppModule, { bufferLogs: false });

    app.useLogger(app.get(PinoLogger));

    app.use(helmet());
    app.use(compression());

    const corsOrigin = process.env.CORS_ORIGIN ?? 'http://localhost:5173';
    app.enableCors({
      origin:
        corsOrigin === '*' && process.env.NODE_ENV === 'production'
          ? false
          : corsOrigin.split(',').map((o) => o.trim()),
      credentials: true,
    });

    app.setGlobalPrefix('api');
    app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });

    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
      }),
    );

    app.useGlobalFilters(new HttpExceptionFilter());
    app.useGlobalInterceptors(new TransformInterceptor());

    if (process.env.NODE_ENV !== 'production') {
      const doc = new DocumentBuilder()
        .setTitle('Roots — API Gateway')
        .setDescription('Unified API surface for all Roots services')
        .setVersion('1.0')
        .addBearerAuth()
        .build();
      SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, doc));
    }

    const port = process.env.GATEWAY_PORT ?? process.env.PORT ?? 3000;
    await app.listen(port);

    app.get(PinoLogger).log(`API Gateway running on port ${port}`);
    app.get(PinoLogger).log(`Environment: ${process.env.NODE_ENV ?? 'development'}`);

    if (process.env.NODE_ENV !== 'production') {
      app.get(PinoLogger).log(`Swagger docs: http://localhost:${port}/api/docs`);
    }
  } catch (error) {
    Logger.error('Failed to start API Gateway:', error);
    process.exit(1);
  }
}

bootstrap();
