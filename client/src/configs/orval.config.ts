import { resolve } from 'node:path';
import { defineConfig, type InputTransformerFn } from 'orval';

const fromClient = (path: string) => resolve(import.meta.dirname, '../..', path);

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
        operations: {
          quoteOrder: { query: { useQuery: true, useMutation: false } },
        },
      },
    },
  },
});
