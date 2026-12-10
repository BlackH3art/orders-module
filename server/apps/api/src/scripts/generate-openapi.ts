import { NestFactory } from '@nestjs/core';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { AppModule } from '../app.module';
import { API_PREFIX } from '../constants/app.constants';
import { createOpenApiDocument } from '../settings/openapi.setup';
import { findDanglingSchemaRefs } from '../utils/openapi.utils';

/**
 * Writes the OpenAPI document to a file (default: openapi.json) for client code generation.
 * Preview mode builds the module graph without instantiating providers, so no database
 * or Redis is needed. Usage: npm run openapi [-- <output path>]
 */
async function generateOpenApi(): Promise<void> {
  const output = resolve(process.argv[2] ?? 'openapi.json');
  const app = await NestFactory.create(AppModule, {
    preview: true,
    logger: ['error'],
  });

  app.setGlobalPrefix(API_PREFIX);

  const document = createOpenApiDocument(app);
  const dangling = findDanglingSchemaRefs(document);

  if (dangling.length > 0) {
    throw new Error(`Unresolved schema refs: ${dangling.join(', ')}`);
  }

  writeFileSync(output, `${JSON.stringify(document, null, 2)}\n`);
  await app.close();

  console.log(
    `OpenAPI document written to ${output} (${Object.keys(document.paths).length} paths)`,
  );
}

void generateOpenApi();
