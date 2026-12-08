import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types';
import type { ProductResponse } from '../src/modules/products/products.dto.schema';
import { QuoteResponseSchema } from '../src/modules/orders/orders.dto.schema';
import { createTestApp } from './create-test-app';
import { seededProducts } from './seed-fixtures';

describe('POST /api/orders/quote (e2e)', () => {
  let app: INestApplication<App>;
  let products: Record<string, ProductResponse>;

  beforeAll(async () => {
    app = await createTestApp();
    products = await seededProducts(app);
  });

  afterAll(async () => {
    await app.close();
  });

  const quote = (body: object) =>
    request(app.getHttpServer()).post('/api/orders/quote').send(body);

  it('prices lines, category discount and GB VAT on the server', async () => {
    const res = await quote({
      email: 'alex@example.com',
      items: [
        { productId: products['Oak dining table'].id, quantity: 1 },
        { productId: products['Ceramic desk lamp'].id, quantity: 2 },
      ],
      couponCode: 'spring10',
    }).expect(200);

    const body = QuoteResponseSchema.parse(res.body);
    expect(body).toMatchObject({
      currency: 'GBP',
      vatRateBps: 2000,
      coupon: {
        code: 'SPRING10',
        discountPercentage: 10,
        category: 'furniture',
      },
      subtotalMinor: 44900 + 2 * 3900,
      discountMinor: 4490, // furniture line only
      netMinor: 48210,
      vatMinor: 9642,
      totalMinor: 57852,
    });
  });

  it('returns 422 when a product is not sold in the customer currency', async () => {
    const res = await quote({
      email: 'alex@example.com',
      items: [{ productId: products['USB-C dock'].id, quantity: 1 }],
    }).expect(422);
    expect(res.body).toMatchObject({ code: 'PRODUCT_NOT_SOLD_IN_CURRENCY' });
  });

  it('returns 422 for an expired coupon', async () => {
    const res = await quote({
      email: 'alex@example.com',
      items: [{ productId: products['Wireless headphones'].id, quantity: 1 }],
      couponCode: 'TECH15',
    }).expect(422);
    expect(res.body).toMatchObject({ code: 'COUPON_EXPIRED' });
  });

  it('returns 404 for an unknown customer and 400 for an empty cart', async () => {
    await quote({
      email: 'nobody@example.com',
      items: [{ productId: products['Oak dining table'].id, quantity: 1 }],
    }).expect(404);
    const res = await quote({ email: 'alex@example.com', items: [] }).expect(
      400,
    );
    expect(res.body).toMatchObject({ code: 'VALIDATION_FAILED' });
  });
});
