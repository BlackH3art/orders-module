import type { INestApplication } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { App } from 'supertest/types';
import type { OrderResponse } from '../src/modules/orders/orders.dto.schema';
import { createTestApp } from './create-test-app';
import { createOrderFixtures } from './order-fixtures';

describe('POST /api/orders (e2e)', () => {
  let app: INestApplication<App>;
  let fx: Awaited<ReturnType<typeof createOrderFixtures>>;

  beforeAll(async () => {
    app = await createTestApp();
    fx = await createOrderFixtures(app);
  });

  afterAll(async () => {
    await fx.cleanup();
    await app.close();
  });

  const placeOrder = (body: object, idempotencyKey?: string) => {
    const req = request(app.getHttpServer()).post('/api/orders');
    if (idempotencyKey) void req.set('Idempotency-Key', idempotencyKey);
    return req.send(body);
  };

  it('creates an order with snapshot totals, reserves stock and sets the payment deadline', async () => {
    const res = await placeOrder({
      email: fx.customer.email,
      items: [{ productId: fx.products.regular.id, quantity: 2 }],
      couponCode: 'TEST10',
    }).expect(201);

    const order = res.body as OrderResponse & {
      createdAt: string;
      expiresAt: string;
    };
    expect(order).toMatchObject({
      reference: `ORD-${order.number}`,
      status: 'awaiting_payment',
      paymentStatus: 'pending',
      currency: 'GBP',
      subtotalMinor: 20000,
      discountMinor: 2000,
      vatMinor: 3600,
      totalMinor: 21600,
      coupon: { code: 'TEST10', discountPercentage: 10 },
      allowedActions: ['pay'],
      lastPaymentAttempt: null,
      emailStatus: null,
    });

    expect(
      new Date(order.expiresAt).getTime() - new Date(order.createdAt).getTime(),
    ).toBe(10 * 60_000);
    expect(order.events.map((e) => e.type)).toEqual(['order_placed']);

    const product = await fx.prisma.product.findUniqueOrThrow({
      where: { id: fx.products.regular.id },
    });
    expect(product.inStock).toBe(8);
  });

  it('never oversells: concurrent orders for the last item → exactly one wins', async () => {
    const attempts = await Promise.all(
      Array.from({ length: 5 }, () =>
        placeOrder({
          email: fx.customer.email,
          items: [{ productId: fx.products.lastOne.id, quantity: 1 }],
        }),
      ),
    );

    const statuses = attempts.map((r) => r.status).sort();
    expect(statuses).toEqual([201, 422, 422, 422, 422]);
    expect(attempts.find((r) => r.status === 422)?.body).toMatchObject({
      code: 'INSUFFICIENT_STOCK',
    });

    const product = await fx.prisma.product.findUniqueOrThrow({
      where: { id: fx.products.lastOne.id },
    });
    expect(product.inStock).toBe(0);
  });

  it('sells backorder products beyond stock', async () => {
    await placeOrder({
      email: fx.customer.email,
      items: [{ productId: fx.products.backorder.id, quantity: 3 }],
    }).expect(201);
  });

  it('returns the same order when a request is retried with the same Idempotency-Key', async () => {
    const key = randomUUID();
    const body = {
      email: fx.customer.email,
      items: [{ productId: fx.products.regular.id, quantity: 1 }],
    };

    const first = await placeOrder(body, key).expect(201);
    const retry = await placeOrder(body, key).expect(200);
    expect((retry.body as { id: string }).id).toBe(
      (first.body as { id: string }).id,
    );

    const reused = await placeOrder(
      { ...body, email: 'alex@example.com' },
      key,
    ).expect(422);
    expect(reused.body).toMatchObject({ code: 'IDEMPOTENCY_KEY_REUSED' });
  });

  it('rejects unknown customers and invalid coupons without reserving stock', async () => {
    const before = await fx.prisma.product.findUniqueOrThrow({
      where: { id: fx.products.regular.id },
    });

    await placeOrder({
      email: 'nobody@example.com',
      items: [{ productId: fx.products.regular.id, quantity: 1 }],
    }).expect(404);
    const res = await placeOrder({
      email: fx.customer.email,
      items: [{ productId: fx.products.regular.id, quantity: 1 }],
      couponCode: 'NOPE',
    }).expect(422);
    expect(res.body).toMatchObject({ code: 'COUPON_NOT_FOUND' });

    const after = await fx.prisma.product.findUniqueOrThrow({
      where: { id: fx.products.regular.id },
    });
    expect(after.inStock).toBe(before.inStock);
  });
});
