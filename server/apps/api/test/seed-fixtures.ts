import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types';
import {
  ProductResponseSchema,
  type ProductResponse,
} from '../src/modules/products/products.dto.schema';

/** Seeded product ids by name (ids are generated uuids, so tests look them up). */
export async function seededProducts(
  app: INestApplication<App>,
): Promise<Record<string, ProductResponse>> {
  const res = await request(app.getHttpServer()).get('/api/products');
  const products = ProductResponseSchema.array().parse(res.body);
  return Object.fromEntries(products.map((p) => [p.name, p]));
}
