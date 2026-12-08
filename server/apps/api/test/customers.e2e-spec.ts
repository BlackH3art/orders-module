import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types';
import { CustomerResponseSchema } from '../src/modules/customers/customers.dto.schema';
import { createTestApp } from './create-test-app';

describe('GET /api/customers/lookup (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('finds a customer case-insensitively, with coupons', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/customers/lookup')
      .query({ email: '  Alex@Example.com ' })
      .expect(200);

    const customer = CustomerResponseSchema.parse(res.body);
    expect(customer).toMatchObject({
      email: 'alex@example.com',
      deliveryCountry: 'GB',
      orderCurrency: 'GBP',
    });
    expect(customer.coupons.map((c) => c.code)).toEqual([
      'SPRING10',
      'TECH15',
      'WELCOME5',
    ]);
  });

  it('returns 404 CUSTOMER_NOT_FOUND for an unknown email', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/customers/lookup')
      .query({ email: 'nobody@example.com' })
      .expect(404);
    expect(res.body).toMatchObject({ code: 'CUSTOMER_NOT_FOUND' });
  });

  it('returns 400 VALIDATION_FAILED for a malformed email', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/customers/lookup')
      .query({ email: 'not-an-email' })
      .expect(400);
    expect(res.body).toMatchObject({
      code: 'VALIDATION_FAILED',
      details: { issues: [{ path: 'email' }] },
    });
  });
});
