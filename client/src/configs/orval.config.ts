import { resolve } from 'node:path';
import { defineConfig, type InputTransformerFn } from 'orval';

/**
 * Generates TanStack Query hooks and models from the server's OpenAPI document
 * (`../server/openapi.json`). Run `npm run api:generate`; never edit `src/api/generated`.
 */

/** Paths below are relative to the client root (Orval resolves them from this file's folder). */
const fromClient = (path: string) => resolve(import.meta.dirname, '../..', path);

/** Server paths carry its global `/api` prefix; the axios base URL (VITE_API_URL) adds it. */
const stripApiPrefix: InputTransformerFn = (spec) => ({
  ...spec,
  paths: Object.fromEntries(
    Object.entries(spec.paths ?? {}).map(([path, item]) => [
      path.replace(/^\/api(?=\/)/, ''),
      item,
    ]),
  ),
});

export default defineConfig({
  orders: {
    input: {
      target: fromClient('../server/openapi.json'),
      override: { transformer: stripApiPrefix },
    },
    output: {
      mode: 'tags-split',
      client: 'react-query',
      httpClient: 'axios',
      target: fromClient('src/api/generated/endpoints'),
      schemas: fromClient('src/api/generated/models'),
      clean: true,
      headers: true,
      override: {
        mutator: { path: fromClient('src/api/api-client.ts'), name: 'apiRequest' },
      },
    },
  },
});
