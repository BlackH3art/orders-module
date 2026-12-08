import type { INestApplication } from '@nestjs/common';
import { HttpExceptionFilter } from '../filters/http-exception.filter';

/** Shared by main.ts and e2e tests, so tests run the same HTTP pipeline as production. */
export function configureApp(app: INestApplication): INestApplication {
  app.setGlobalPrefix('api');
  app.useGlobalFilters(new HttpExceptionFilter());
  app.enableShutdownHooks();
  return app;
}
