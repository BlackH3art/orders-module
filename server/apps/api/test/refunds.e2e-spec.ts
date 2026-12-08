import type { INestApplication } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { App } from 'supertest/types';

import type { RefundResponse } from '../src/modules/refunds/refunds.dto.schema';

import { createTestApp } from './create-test-app';
import { createOrderFixtures } from './order-fixtures';

describe('POST /api/orders/:id/refund (e2e)', () => {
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

  const refund = (orderId: string) =>
    request(app.getHttpServer()).post(`/api/orders/${orderId}/refund`);

  const placePaidOrder = async (): Promise<string> => {
    const orderId = await fx.placeOrder(app.getHttpServer());

    await request(app.getHttpServer())
      .post(`/api/orders/${orderId}/payments`)
      .set('Idempotency-Key', randomUUID())
      .send({ outcome: 'succeeded' })
      .expect(201);

    return orderId;
  };

  it('accepts a full refund of a paid order and marks it refund_pending', async () => {
    const orderId = await placePaidOrder();

    const body = (await refund(orderId).expect(202)).body as RefundResponse;

    expect(body.refund).toMatchObject({
      status: 'pending',
      amountMinor: body.order.totalMinor,
      currency: body.order.currency,
      processedAt: null,
    });
    expect(body.order).toMatchObject({
      status: 'confirmed',
      paymentStatus: 'refund_pending',
      allowedActions: [],
      refund: { status: 'pending' },
    });
    expect(body.order.events[0].type).toBe('refund_requested');
  });

  it('a repeated request returns the existing refund; concurrent requests create one', async () => {
    const orderId = await placePaidOrder();

    const first = (await refund(orderId).expect(202)).body as RefundResponse;
    const again = (await refund(orderId).expect(200)).body as RefundResponse;

    expect(again.refund.id).toBe(first.refund.id);

    const racedId = await placePaidOrder();
    const results = await Promise.all(
      Array.from({ length: 4 }, () => refund(racedId)),
    );

    expect(results.filter((r) => r.status === 202)).toHaveLength(1);
    expect(await fx.prisma.refund.count({ where: { orderId: racedId } })).toBe(
      1,
    );
  });

  it('rejects refunding an unpaid order (409) and unknown orders (404)', async () => {
    const unpaidId = await fx.placeOrder(app.getHttpServer());

    const unpaid = await refund(unpaidId).expect(409);

    expect(unpaid.body).toMatchObject({ code: 'INVALID_STATUS_TRANSITION' });

    await refund(randomUUID()).expect(404);
    await refund('not-a-uuid').expect(400);
  });
});
