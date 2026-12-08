import { getQueueToken } from '@nestjs/bullmq';
import type { INestApplicationContext } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Job, Queue } from 'bullmq';
import { randomUUID } from 'node:crypto';

import { OrdersService } from '@app/orders';
import {
  PaymentsModule,
  PaymentsService,
  RefundProviderService,
  RefundsService,
} from '@app/payments';
import { JobName, QueueName, type OrderJobData } from '@app/queue';

import { RefundProcessingProcessor } from '../src/modules/refund-processing/refund-processing.processor';
import { WorkerModule } from '../src/worker.module';

import { createWorkerFixtures } from './worker-fixtures';

describe('Refund processing (e2e)', () => {
  let app: INestApplicationContext;
  let fx: Awaited<ReturnType<typeof createWorkerFixtures>>;
  let processor: RefundProcessingProcessor;
  let refundsQueue: Queue;
  const provider = { refund: jest.fn<Promise<void>, [unknown]>() };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [WorkerModule, PaymentsModule],
    })
      .overrideProvider(RefundProviderService)
      .useValue(provider)
      .compile();

    app = await moduleRef.init();
    fx = await createWorkerFixtures(app);
    processor = app.get(RefundProcessingProcessor);
    refundsQueue = app.get(getQueueToken(QueueName.Refunds));
  });

  afterAll(async () => {
    await fx.cleanup();
    await app.close();
  });

  beforeEach(() => {
    provider.refund.mockReset();
    provider.refund.mockResolvedValue(undefined);
  });

  const run = (name: JobName, orderId?: string, attemptsMade = 0) =>
    processor.process({
      name,
      data: { orderId },
      attemptsMade,
      opts: { attempts: 5 },
    } as Job<OrderJobData>);

  /** A paid order with a requested refund; its queued job is removed so the test drives processing. */
  const refundRequested = async (): Promise<string> => {
    const orderId = await fx.placeOrder(1);

    await app.get(PaymentsService).pay({
      orderId,
      outcome: 'succeeded',
      idempotencyKey: randomUUID(),
    });
    await app.get(RefundsService).request(orderId);
    await refundsQueue.remove(`${JobName.ProcessRefund}-${orderId}`);

    return orderId;
  };

  const stateOf = (orderId: string) =>
    fx.prisma.order.findUniqueOrThrow({
      where: { id: orderId },
      include: { refund: true },
    });

  it('requesting a refund enqueues its processing job', async () => {
    const orderId = await fx.placeOrder(1);

    await app.get(PaymentsService).pay({
      orderId,
      outcome: 'succeeded',
      idempotencyKey: randomUUID(),
    });
    await app.get(RefundsService).request(orderId);

    const job = await refundsQueue.getJob(
      `${JobName.ProcessRefund}-${orderId}`,
    );

    expect(job?.data).toEqual({ orderId });
    expect(job?.opts.delay).toBeGreaterThan(0);

    await job?.remove().catch(() => undefined);
  });

  it('completes the refund: refund succeeded, order refunded; a duplicate job changes nothing', async () => {
    const orderId = await refundRequested();

    expect((await stateOf(orderId)).paymentStatus).toBe('refund_pending');
    expect(await run(JobName.ProcessRefund, orderId)).toBe(1);
    expect(await stateOf(orderId)).toMatchObject({
      status: 'refunded',
      paymentStatus: 'refunded',
      refundedAt: expect.any(Date) as Date,
      refund: { status: 'succeeded', processedAt: expect.any(Date) as Date },
    });

    expect(await run(JobName.ProcessRefund, orderId)).toBe(0);
    expect(await run(JobName.ProcessRefund, randomUUID())).toBe(0);
  });

  it('the sweep completes refunds whose job was missed, after a grace period', async () => {
    const orderId = await refundRequested();

    await run(JobName.SweepPendingRefunds);

    expect((await stateOf(orderId)).paymentStatus).toBe('refund_pending');

    await fx.prisma.refund.update({
      where: { orderId },
      data: { requestedAt: new Date(Date.now() - 5 * 60_000) },
    });

    expect(await run(JobName.SweepPendingRefunds)).toBeGreaterThanOrEqual(1);
    expect((await stateOf(orderId)).paymentStatus).toBe('refunded');
  });

  it('a provider failure is retried; the order stays refund_pending until it succeeds', async () => {
    const orderId = await refundRequested();

    provider.refund.mockRejectedValueOnce(new Error('503 service unavailable'));

    await expect(run(JobName.ProcessRefund, orderId)).rejects.toThrow('503');
    expect(await stateOf(orderId)).toMatchObject({
      paymentStatus: 'refund_pending',
      refund: { status: 'pending', processedAt: null },
    });

    expect(await run(JobName.ProcessRefund, orderId, 1)).toBe(1);
    expect((await stateOf(orderId)).paymentStatus).toBe('refunded');
  });

  it('after the last attempt the refund is failed and the order stays refund_pending', async () => {
    const orderId = await refundRequested();

    provider.refund.mockRejectedValue(new Error('503 service unavailable'));

    await expect(run(JobName.ProcessRefund, orderId, 4)).rejects.toThrow('503');
    expect(await stateOf(orderId)).toMatchObject({
      status: 'confirmed',
      paymentStatus: 'refund_pending',
      refund: {
        status: 'failed',
        failureReason: expect.stringContaining('503') as string,
        processedAt: expect.any(Date) as Date,
      },
    });

    const order = await app.get(OrdersService).getById(orderId);

    expect(order.refund?.status).toBe('failed');
    expect(await run(JobName.ProcessRefund, orderId)).toBe(0);
  });

  it('the sweep keeps going when one refund fails', async () => {
    const failing = await refundRequested();
    const healthy = await refundRequested();

    await fx.prisma.refund.updateMany({
      where: { orderId: { in: [failing, healthy] } },
      data: { requestedAt: new Date(Date.now() - 5 * 60_000) },
    });

    const failingRefund = await fx.prisma.refund.findUniqueOrThrow({
      where: { orderId: failing },
    });

    provider.refund.mockImplementation((refund) =>
      (refund as { id: string }).id === failingRefund.id
        ? Promise.reject(new Error('503 service unavailable'))
        : Promise.resolve(),
    );

    await run(JobName.SweepPendingRefunds);

    expect((await stateOf(failing)).refund?.status).toBe('pending');
    expect((await stateOf(healthy)).paymentStatus).toBe('refunded');
  });
});
