import 'reflect-metadata';
import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  // Trust Traefik / Dokploy reverse proxy headers (X-Forwarded-For, X-Forwarded-Proto)
  const httpAdapter = app.getHttpAdapter();
  const expressApp = httpAdapter.getInstance();
  if (typeof expressApp?.set === 'function') {
    expressApp.set('trust proxy', 1);
  }

  const corsRaw = config.get<string>('CORS_ORIGIN') || '*';
  const origins = corsRaw
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.enableCors({
    origin: origins.includes('*') ? true : origins,
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: false,
      transform: true,
    })
  );

  const port = Number(config.get<string>('PORT') || '8080');
  await app.listen(port, '0.0.0.0');
  logger.log(`Payment Workbench NestJS API listening on http://localhost:${port}/api`);
}

bootstrap();
