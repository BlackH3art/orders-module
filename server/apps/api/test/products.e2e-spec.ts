import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types';
import { ProductResponseSchema } from '../src/modules/products/products.dto.schema';
import { createTestApp } from './create-test-app';

describe('GET /api/products (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns the seeded catalogue in the documented shape', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/products')
      .expect(200);

    const products = ProductResponseSchema.array().parse(res.body);
    expect(products.length).toBeGreaterThanOrEqual(6);

    const dock = products.find((p) => p.name === 'USB-C dock');
    expect(dock?.priceList).toEqual({ eurMinor: 9900 }); // EUR-only product
    const lamp = products.find((p) => p.name === 'Ceramic desk lamp');
    expect(lamp?.category).toBeNull();
  });
});
