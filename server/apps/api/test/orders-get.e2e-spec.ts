import type { INestApplication } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { App } from 'supertest/types';
import type { OrderResponse } from '../src/modules/orders/orders.dto.schema';
import { createTestApp } from './create-test-app';
import { createOrderFixtures } from './order-fixtures';

describe('GET /api/orders/:id (e2e)', () => {
  let app: INestApplication<App>;
  let fx: Awaited<ReturnType<typeof createOrderFixtures>>;
  let created: OrderResponse;

  beforeAll(async () => {
    app = await createTestApp();
    fx = await createOrderFixtures(app);
    const res = await request(app.getHttpServer())
      .post('/api/orders')
      .send({
        email: fx.customer.email,
        items: [
          { productId: fx.products.regular.id, quantity: 1 },
          { productId: fx.products.backorder.id, quantity: 2 },
        ],
      })
      .expect(201);
    created = res.body as OrderResponse;
  });

  afterAll(async () => {
    await fx.cleanup();
    await app.close();
  });

  const get = (id: string) =>
    request(app.getHttpServer()).get(`/api/orders/${id}`);

  it('returns the order with lines, customer and allowed actions', async () => {
    const res = await get(created.id).expect(200);
    const order = res.body as OrderResponse;

    expect(order).toMatchObject({
      id: created.id,
      reference: created.reference,
      status: 'awaiting_payment',
      paymentStatus: 'pending',
      totalMinor: created.totalMinor,
      customer: { name: fx.customer.name, email: fx.customer.email },
      allowedActions: ['pay'],
    });
    expect(order.lines).toHaveLength(2);
  });

  it('shows no pay action once the payment deadline has passed', async () => {
    await fx.prisma.order.update({
      where: { id: created.id },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    const res = await get(created.id).expect(200);
    expect((res.body as OrderResponse).allowedActions).toEqual([]);
  });

  it('returns 404 for an unknown id and 400 for a malformed one', async () => {
    const missing = await get(randomUUID()).expect(404);
    expect(missing.body).toMatchObject({ code: 'ORDER_NOT_FOUND' });
    await get('not-a-uuid').expect(400);
  });
});
