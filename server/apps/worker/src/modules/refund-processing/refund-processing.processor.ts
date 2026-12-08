import {
  InjectQueue,
  OnWorkerEvent,
  Processor,
  WorkerHost,
} from '@nestjs/bullmq';
import { Logger, type OnApplicationBootstrap } from '@nestjs/common';
import type { Job, Queue } from 'bullmq';

import { RefundsService } from '@app/payments';
import {
  JobName,
  QueueName,
  REFUND_SWEEP_GRACE_MS,
  REFUND_SWEEP_INTERVAL_MS,
  SWEEP_BATCH_SIZE,
  type OrderJobData,
} from '@app/queue';

/**
 * Completes requested refunds (simulated provider):
 * - `process-refund`: enqueued by the API with a short delay. Provider failures are retried
 *   with exponential backoff; after the last attempt the refund is marked failed and the job
 *   stays in the failed set (dead-letter)
 * - `sweep-pending-refunds`: repeatable safety net for refunds whose job was missed
 */
@Processor(QueueName.Refunds)
export class RefundProcessingProcessor
  extends WorkerHost
  implements OnApplicationBootstrap
{
  private readonly logger = new Logger(RefundProcessingProcessor.name);

  constructor(
    private readonly refunds: RefundsService,
    @InjectQueue(QueueName.Refunds)
    private readonly queue: Queue<OrderJobData>,
  ) {
    super();
  }

  async onApplicationBootstrap(): Promise<void> {
    await this.queue.upsertJobScheduler(
      JobName.SweepPendingRefunds,
      { every: REFUND_SWEEP_INTERVAL_MS },
      { name: JobName.SweepPendingRefunds },
    );
  }

  /** @returns how many refunds were completed */
  async process(job: Job<OrderJobData>): Promise<number> {
    if (job.name === JobName.SweepPendingRefunds) return this.sweep();

    const attempt = job.attemptsMade + 1;
    const maxAttempts = job.opts.attempts ?? 1;

    try {
      const completed = await this.complete(job.data.orderId, {
        finalAttempt: attempt >= maxAttempts,
      });

      return completed ? 1 : 0;
    } catch (error) {
      this.logger.warn(
        `Refund for order ${job.data.orderId} failed (attempt ${attempt}/${maxAttempts}): ${String(error)}`,
      );

      throw error;
    }
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job<OrderJobData>): void {
    if (job.attemptsMade >= (job.opts.attempts ?? 1)) {
      this.logger.error(
        `Refund for order ${job.data.orderId} gave up after ${job.attemptsMade} attempts; marked failed, kept in the failed set`,
      );
    }
  }

  private async complete(
    orderId: string,
    options: { finalAttempt: boolean },
  ): Promise<boolean> {
    const refunded = await this.refunds.process(orderId, options);

    if (refunded) {
      this.logger.log(`Refund for order ORD-${refunded.number} completed`);
    }

    return refunded !== null;
  }

  private async sweep(): Promise<number> {
    const ids = await this.refunds.findPendingOrderIds(
      new Date(Date.now() - REFUND_SWEEP_GRACE_MS),
      SWEEP_BATCH_SIZE,
    );
    let completed = 0;

    for (const id of ids) {
      try {
        if (await this.complete(id, { finalAttempt: false })) completed++;
      } catch (error) {
        this.logger.warn(
          `Sweep could not complete refund for order ${id}, will retry: ${String(error)}`,
        );
      }
    }

    if (completed > 0) {
      this.logger.log(`Sweep completed ${completed} pending refund(s)`);
    }

    return completed;
  }
}
