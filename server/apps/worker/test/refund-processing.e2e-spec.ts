import { getQueueToken } from '@nestjs/bullmq';
import type { INestApplicationContext } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Job, Queue } from 'bullmq';
import { randomUUID } from 'node:crypto';

import { PaymentsModule, PaymentsService, RefundsService } from '@app/payments';
import { JobName, QueueName, type OrderJobData } from '@app/queue';

import { RefundProcessingProcessor } from '../src/modules/refund-processing/refund-processing.processor';
import { WorkerModule } from '../src/worker.module';

import { createWorkerFixtures } from './worker-fixtures';

describe('Refund processing (e2e)', () => {
  let app: INestApplicationContext;
  let fx: Awaited<ReturnType<typeof createWorkerFixtures>>;
  let processor: RefundProcessingProcessor;
  let refundsQueue: Queue;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [WorkerModule, PaymentsModule],
    }).compile();

    app = await moduleRef.init();
    fx = await createWorkerFixtures(app);
    processor = app.get(RefundProcessingProcessor);
    refundsQueue = app.get(getQueueToken(QueueName.Refunds));
  });

  afterAll(async () => {
    await fx.cleanup();
    await app.close();
  });

  const run = (name: JobName, orderId?: string) =>
    processor.process({ name, data: { orderId } } as Job<OrderJobData>);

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
});
