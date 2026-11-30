import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import { json, urlencoded } from 'express';
import { AppModule } from './app.module';
import { resolveSecrets } from './config/secrets';

async function bootstrap() {
  const logger = new Logger('Bootstrap');

  // ── Resolve Google Secret Manager references BEFORE NestJS boots ───────────
  // In production: any env var with value "sm://project/secret" is replaced
  // with the actual secret value from Secret Manager. No-op in dev/test.
  await resolveSecrets();

  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log', 'debug'] });

  const config = app.get(ConfigService);
  const port   = config.get<number>('PORT', 4000);
  const prefix = config.get<string>('API_PREFIX', 'api/v1');

  // ── Security headers (lightweight, zero extra dependency) ──────────────────
  app.use((_req: any, res: any, next: () => void) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.removeHeader('X-Powered-By');
    next();
  });

  // ── Bounded request body sizes (DoS protection) ────────────────────────────
  app.use(json({ limit: '1mb' }));
  app.use(urlencoded({ extended: true, limit: '1mb' }));

  // ── Global URI versioning prefix (/api/v1) ─────────────────────────────────
  app.setGlobalPrefix(prefix);

  // ── Strict global DTO validation pipe ──────────────────────────────────────
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // ── CORS (supports exact origins and safe subdomain wildcards like https://intam-offical-*.vercel.app) ──
  const rawOrigins = config
    .get<string>('ALLOWED_ORIGINS', 'http://localhost:3000')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  const compiledOrigins: (string | RegExp)[] = rawOrigins.map((pattern) => {
    if (!pattern.includes('*')) return pattern;
    const escaped = pattern
      .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
      .replace(/\*/g, '[a-zA-Z0-9-]+');
    return new RegExp(`^${escaped}$`);
  });

  app.enableCors({
    origin: compiledOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  // ── Graceful shutdown for Cloud Run SIGTERM / SIGINT ──────────────────────
  app.enableShutdownHooks();

  // ── Swagger / OpenAPI documentation ────────────────────────────────────────
  if (config.get('NODE_ENV') !== 'production' || config.get('ENABLE_SWAGGER') === 'true') {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('INTAM SOLUTIONS API')
      .setDescription(
        'Enterprise REST API (v1) for the INTAM SOLUTIONS platform. ' +
        'All responses follow the { success, data, timestamp } envelope; ' +
        'errors follow { success: false, statusCode, error, message, path, timestamp }.',
      )
      .setVersion('1.0.0')
      .addBearerAuth({
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Paste the accessToken returned by POST /api/v1/auth/login',
      })
      .addTag('Authentication', 'Login, registration, token rotation, logout, profile')
      .addTag('Users', 'User management (admin) & own profile')
      .addTag('Pages', 'CMS pages with slug lookup and publish workflow')
      .addTag('Services', 'Company services catalogue')
      .addTag('Products', 'Products catalogue with publish workflow')
      .addTag('Projects', 'Portfolio projects & featured showcase')
      .addTag('Enquiries', 'Public contact enquiries & admin triage')
      .addTag('Careers', 'Job postings with open/close lifecycle')
      .addTag('Media', 'Authenticated file uploads and asset management')
      .addTag('Notifications', 'User notifications & multi-channel dispatch')
      .addTag('Admin', 'Aggregated platform metrics (admin only)')
      .build();
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('docs', app, document, {
      swaggerOptions: { persistAuthorization: true },
    });
    logger.log(`Swagger available at /docs`);
  }

  await app.listen(port, '0.0.0.0');
  logger.log(`Application listening on 0.0.0.0:${port}/${prefix}`);
}

bootstrap();
