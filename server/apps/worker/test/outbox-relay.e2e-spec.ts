import { getQueueToken } from '@nestjs/bullmq';
import type { INestApplicationContext } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Queue } from 'bullmq';
import { randomUUID } from 'node:crypto';

import { PaymentsModule, PaymentsService } from '@app/payments';
import { JobName, QueueName } from '@app/queue';

import { OutboxRelayService } from '../src/modules/outbox-relay/outbox-relay.service';
import { WorkerModule } from '../src/worker.module';

import { createWorkerFixtures } from './worker-fixtures';

describe('Outbox relay (e2e)', () => {
  let app: INestApplicationContext;
  let fx: Awaited<ReturnType<typeof createWorkerFixtures>>;
  let emailQueue: Queue;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [WorkerModule, PaymentsModule],
    }).compile();

    app = await moduleRef.init();
    fx = await createWorkerFixtures(app);
    emailQueue = app.get(getQueueToken(QueueName.Email));
  });

  afterAll(async () => {
    await fx.cleanup();
    await app.close();
  });

  it('publishes the order_paid event of a payment to the email queue exactly once', async () => {
    const orderId = await fx.placeOrder(1);

    await app.get(PaymentsService).pay({
      orderId,
      outcome: 'succeeded',
      idempotencyKey: randomUUID(),
    });

    const relay = app.get(OutboxRelayService);

    await relay.relayBatch(1000);

    const event = await fx.prisma.outboxEvent.findFirstOrThrow({
      where: { aggregateId: orderId },
    });
    const jobId = `${JobName.SendOrderConfirmation}-${orderId}`;
    const job = await emailQueue.getJob(jobId);

    expect(event).toMatchObject({
      publishedAt: expect.any(Date) as Date,
      attempts: 1,
    });
    expect(job?.data).toEqual({ orderId });

    // Already published: a later relay run doesn't touch it again.
    await relay.relayBatch(1000);

    expect(
      (
        await fx.prisma.outboxEvent.findUniqueOrThrow({
          where: { id: event.id },
        })
      ).attempts,
    ).toBe(1);

    await job?.remove().catch(() => undefined);
  });
});
