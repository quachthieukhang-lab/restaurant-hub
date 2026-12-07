import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { API_PREFIX, loadAppConfig, loadDotEnv } from './config/app.config.js';
import { configureApp } from './configure-app.js';

async function bootstrap() {
  loadDotEnv();
  const config = loadAppConfig();
  const app = await NestFactory.create(AppModule);

  configureApp(app, config.webOrigins);
  app.enableCors({ origin: config.webOrigins, credentials: true });
  app.enableShutdownHooks();

  await app.listen(config.port);
  new Logger('Bootstrap').log(
    `Restaurant Hub API: http://localhost:${config.port}/${API_PREFIX}`,
  );
}
await bootstrap();
