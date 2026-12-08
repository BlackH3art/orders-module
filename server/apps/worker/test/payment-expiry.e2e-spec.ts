import type { INestApplicationContext } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Job } from 'bullmq';
import { randomUUID } from 'node:crypto';

import { OrdersService } from '@app/orders';
import { PaymentsModule, PaymentsService } from '@app/payments';
import { JobName, type OrderJobData } from '@app/queue';

import { PaymentExpiryProcessor } from '../src/modules/payment-expiry/payment-expiry.processor';
import { WorkerModule } from '../src/worker.module';

import { createWorkerFixtures } from './worker-fixtures';

describe('Payment expiry (e2e)', () => {
  let app: INestApplicationContext;
  let fx: Awaited<ReturnType<typeof createWorkerFixtures>>;
  let processor: PaymentExpiryProcessor;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [WorkerModule, PaymentsModule],
    }).compile();

    app = await moduleRef.init();
    fx = await createWorkerFixtures(app);
    processor = app.get(PaymentExpiryProcessor);
  });

  afterAll(async () => {
    await fx.cleanup();
    await app.close();
  });

  const run = (name: JobName, orderId?: string) =>
    processor.process({ name, data: { orderId } } as Job<OrderJobData>);

  const orderOf = (id: string) =>
    fx.prisma.order.findUniqueOrThrow({ where: { id } });

  const abandonedCount = async () =>
    (
      await fx.prisma.customer.findUniqueOrThrow({
        where: { id: fx.customer.id },
      })
    ).abandonedOrdersCount;

  it('expires an overdue order: cancels it, releases stock and counts it as abandoned', async () => {
    const before = {
      stock: await fx.stock(),
      abandoned: await abandonedCount(),
    };
    const orderId = await fx.placeOrder(2);

    expect(await fx.stock()).toBe(before.stock - 2);

    await fx.makeOverdue(orderId);

    expect(await run(JobName.ExpireOrder, orderId)).toBe(1);
    expect(await orderOf(orderId)).toMatchObject({
      status: 'cancelled',
      paymentStatus: 'expired',
      expiredAt: expect.any(Date) as Date,
    });
    expect(await fx.stock()).toBe(before.stock);
    expect(await abandonedCount()).toBe(before.abandoned + 1);

    // A second delivery of the same job changes nothing.
    expect(await run(JobName.ExpireOrder, orderId)).toBe(0);
    expect(await fx.stock()).toBe(before.stock);
    expect(await abandonedCount()).toBe(before.abandoned + 1);
  });

  it('leaves orders alone before their deadline, after payment, and when they no longer exist', async () => {
    const pendingId = await fx.placeOrder(1);

    expect(await run(JobName.ExpireOrder, pendingId)).toBe(0);
    expect((await orderOf(pendingId)).paymentStatus).toBe('pending');

    await app.get(PaymentsService).pay({
      orderId: pendingId,
      outcome: 'succeeded',
      idempotencyKey: randomUUID(),
    });
    await fx.makeOverdue(pendingId);

    expect(await run(JobName.ExpireOrder, pendingId)).toBe(0);
    expect((await orderOf(pendingId)).paymentStatus).toBe('paid');

    expect(await run(JobName.ExpireOrder, randomUUID())).toBe(0);
  });

  it('the sweep expires overdue orders whose job was missed', async () => {
    const orderId = await fx.placeOrder(1);

    await fx.makeOverdue(orderId);

    expect(await run(JobName.SweepOverdueOrders)).toBeGreaterThanOrEqual(1);
    expect((await orderOf(orderId)).paymentStatus).toBe('expired');
  });

  it('a payment racing the expiry: exactly one wins and stock and counters stay consistent', async () => {
    const before = {
      stock: await fx.stock(),
      abandoned: await abandonedCount(),
    };
    const orderId = await fx.placeOrder(1);
    const expiresAt = (await orderOf(orderId)).expiresAt;

    const [payment, expired] = await Promise.allSettled([
      app.get(PaymentsService).pay({
        orderId,
        outcome: 'succeeded',
        idempotencyKey: randomUUID(),
      }),
      // The expiry job firing at the deadline, while the payment is still in flight.
      app.get(OrdersService).expire(orderId, expiresAt),
    ]);

    const order = await orderOf(orderId);
    const expiredWon = expired.status === 'fulfilled' && expired.value !== null;

    expect(payment.status === 'fulfilled').toBe(!expiredWon);
    expect(order.paymentStatus).toBe(expiredWon ? 'expired' : 'paid');
    expect(await fx.stock()).toBe(expiredWon ? before.stock : before.stock - 1);
    expect(await abandonedCount()).toBe(
      before.abandoned + (expiredWon ? 1 : 0),
    );
  });
});
