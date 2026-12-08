import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq';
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
 * - `process-refund`: enqueued by the API with a short delay that stands in for the provider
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

    return (await this.complete(job.data.orderId)) ? 1 : 0;
  }

  private async complete(orderId: string): Promise<boolean> {
    const refunded = await this.refunds.process(orderId);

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
      if (await this.complete(id)) completed++;
    }

    if (completed > 0) {
      this.logger.log(`Sweep completed ${completed} pending refund(s)`);
    }

    return completed;
  }
}
