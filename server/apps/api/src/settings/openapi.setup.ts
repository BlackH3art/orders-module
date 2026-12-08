import type { INestApplication } from '@nestjs/common';
import {
  DocumentBuilder,
  SwaggerModule,
  type OpenAPIObject,
} from '@nestjs/swagger';
import { cleanupOpenApiDoc } from 'nestjs-zod';

import {
  OPENAPI_DESCRIPTION,
  OPENAPI_JSON_PATH,
  OPENAPI_TITLE,
  OPENAPI_UI_PATH,
  OPENAPI_VERSION,
} from '../constants/api-docs.constants';
import { removeFormatPatterns } from '../utils/openapi.utils';

/**
 * The OpenAPI document, built from the controllers' decorators and the zod DTO schemas.
 * Used by the running API (Swagger UI) and by `npm run openapi` (openapi.json for Orval).
 * Call after the global prefix is set, so paths include `/api`.
 */
export function createOpenApiDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle(OPENAPI_TITLE)
    .setDescription(OPENAPI_DESCRIPTION)
    .setVersion(OPENAPI_VERSION)
    .build();

  return removeFormatPatterns(
    cleanupOpenApiDoc(SwaggerModule.createDocument(app, config)),
  );
}

/** Swagger UI at /api/docs, the JSON document at /api/docs/openapi.json. */
export function setupSwagger(app: INestApplication): void {
  SwaggerModule.setup(OPENAPI_UI_PATH, app, () => createOpenApiDocument(app), {
    useGlobalPrefix: true,
    jsonDocumentUrl: OPENAPI_JSON_PATH,
  });
}
