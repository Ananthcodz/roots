// api-gateway/src/main.ts
async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Security — only at gateway, remove from services
  app.use(helmet());
  app.use(compression());
  app.enableCors({ origin: process.env.ALLOWED_ORIGINS });

  // Global pipeline
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(new TransformInterceptor(), new TimeoutInterceptor());

  // Rate limiting — only at gateway
  app.use(new RateLimitMiddleware());

  // Docs
  const config = new DocumentBuilder()
    .setTitle('API Gateway')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, config));

  await app.listen(process.env.PORT ?? 3000);
}
