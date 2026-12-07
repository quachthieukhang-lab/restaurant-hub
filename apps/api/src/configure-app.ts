import { INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import { AllExceptionsFilter } from './common/all-exceptions.filter.js';
import { sameOriginWrites } from './common/same-origin-writes.js';
import { API_PREFIX, loadAppConfig } from './config/app.config.js';

/** Cấu hình dùng chung cho main.ts và e2e test để hai bên luôn giống nhau. */
export function configureApp(
  app: INestApplication,
  webOrigins: readonly string[] = loadAppConfig().webOrigins,
): INestApplication {
  app.use(sameOriginWrites(webOrigins));
  app.setGlobalPrefix(API_PREFIX);
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  app.useGlobalFilters(new AllExceptionsFilter());
  return app;
}
