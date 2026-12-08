import type { INestApplication } from '@nestjs/common';

import { setupSwagger } from './openapi.setup';

import { API_PREFIX } from '../constants/app.constants';
import { HttpExceptionFilter } from '../filters/http-exception.filter';

/** Shared by main.ts and e2e tests, so tests run the same HTTP pipeline as production. */
export function configureApp(app: INestApplication): INestApplication {
  app.setGlobalPrefix(API_PREFIX);
  app.useGlobalFilters(new HttpExceptionFilter());
  app.enableShutdownHooks();
  setupSwagger(app);

  return app;
}
