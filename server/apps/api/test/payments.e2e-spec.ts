import type { INestApplication } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { App } from 'supertest/types';

import type { PaymentResponse } from '../src/modules/payments/payments.dto.schema';

import { createTestApp } from './create-test-app';
import { createOrderFixtures } from './order-fixtures';

describe('POST /api/orders/:id/payments (e2e)', () => {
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

  const pay = (
    orderId: string,
    outcome: 'succeeded' | 'failed',
    key: string | null = randomUUID(),
  ) => {
    const req = request(app.getHttpServer()).post(
      `/api/orders/${orderId}/payments`,
    );

    if (key) void req.set('Idempotency-Key', key);

    return req.send({ outcome });
  };

  const placeOrder = () => fx.placeOrder(app.getHttpServer());

  it('a failed attempt keeps the order payable; a retry can succeed', async () => {
    const orderId = await placeOrder();

    const failed = (await pay(orderId, 'failed').expect(201))
      .body as PaymentResponse;

    expect(failed.attempt).toMatchObject({
      outcome: 'failed',
      failureReason: 'Card declined (simulated)',
    });
    expect(failed.order).toMatchObject({
      status: 'awaiting_payment',
      paymentStatus: 'pending',
      allowedActions: ['pay'],
    });

    const paid = (await pay(orderId, 'succeeded').expect(201))
      .body as PaymentResponse;

    expect(paid.attempt).toMatchObject({
      outcome: 'succeeded',
      amountMinor: paid.order.totalMinor,
    });
    expect(paid.order).toMatchObject({
      status: 'confirmed',
      paymentStatus: 'paid',
      allowedActions: ['refund'],
    });
    expect(paid.order.events.map((e) => e.type)).toEqual([
      'payment_succeeded',
      'payment_failed',
      'order_placed',
    ]);
  });

  it('a successful payment counts the order and writes the confirmation outbox event', async () => {
    const before = await fx.prisma.customer.findUniqueOrThrow({
      where: { id: fx.customer.id },
    });
    const orderId = await placeOrder();

    await pay(orderId, 'succeeded').expect(201);

    const after = await fx.prisma.customer.findUniqueOrThrow({
      where: { id: fx.customer.id },
    });
    const events = await fx.prisma.outboxEvent.findMany({
      where: { aggregateId: orderId },
    });

    expect(after.completedOrdersCount).toBe(before.completedOrdersCount + 1);
    expect(events).toMatchObject([{ type: 'order_paid', publishedAt: null }]);
  });

  it('a retry with the same Idempotency-Key returns the recorded attempt', async () => {
    const orderId = await placeOrder();
    const key = randomUUID();

    const first = (await pay(orderId, 'succeeded', key).expect(201))
      .body as PaymentResponse;
    const retry = (await pay(orderId, 'succeeded', key).expect(200))
      .body as PaymentResponse;

    expect(retry.attempt.id).toBe(first.attempt.id);

    const reused = await pay(orderId, 'failed', key).expect(422);

    expect(reused.body).toMatchObject({ code: 'IDEMPOTENCY_KEY_REUSED' });
    expect(await fx.prisma.paymentAttempt.count({ where: { orderId } })).toBe(
      1,
    );
  });

  it('concurrent payments with different keys charge the order exactly once', async () => {
    const orderId = await placeOrder();

    const results = await Promise.all(
      Array.from({ length: 5 }, () => pay(orderId, 'succeeded')),
    );

    expect(results.map((r) => r.status).sort()).toEqual([
      201, 409, 409, 409, 409,
    ]);
    expect(
      await fx.prisma.paymentAttempt.count({
        where: { orderId, outcome: 'succeeded' },
      }),
    ).toBe(1);
  });

  it('rejects paying a paid order (409) and an order past its deadline (409 ORDER_EXPIRED)', async () => {
    const paidId = await placeOrder();

    await pay(paidId, 'succeeded').expect(201);

    const again = await pay(paidId, 'succeeded').expect(409);

    expect(again.body).toMatchObject({ code: 'INVALID_STATUS_TRANSITION' });

    const lateId = await placeOrder();

    await fx.prisma.order.update({
      where: { id: lateId },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });

    const late = await pay(lateId, 'succeeded').expect(409);

    expect(late.body).toMatchObject({ code: 'ORDER_EXPIRED' });
    expect(
      await fx.prisma.paymentAttempt.count({ where: { orderId: lateId } }),
    ).toBe(0);
  });

  it('validates the request', async () => {
    const orderId = await placeOrder();

    const noKey = await pay(orderId, 'succeeded', null).expect(400);

    expect(noKey.body).toMatchObject({ code: 'VALIDATION_FAILED' });

    await request(app.getHttpServer())
      .post(`/api/orders/${orderId}/payments`)
      .set('Idempotency-Key', randomUUID())
      .send({ outcome: 'maybe' })
      .expect(400);

    const missing = await pay(randomUUID(), 'succeeded').expect(404);

    expect(missing.body).toMatchObject({ code: 'ORDER_NOT_FOUND' });
  });
});
