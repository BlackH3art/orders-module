import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import type { JobsOptions, Queue } from 'bullmq';

import {
  ENQUEUE_TIMEOUT_MS,
  REFUND_PROCESSING_DELAY_MS,
} from '../../constants/queue.constants';
import { JobName } from '../../enums/job-name.enum';
import { QueueName } from '../../enums/queue-name.enum';
import type { OrderJobData } from '../../interfaces/order-job.interface';

/**
 * Typed producers. Job ids are deterministic (`<job>-<orderId>`), so enqueuing the same
 * job twice is a no-op while the first one is still stored.
 */
@Injectable()
export class QueueService {
  constructor(
    @InjectQueue(QueueName.PaymentExpiry)
    private readonly expiryQueue: Queue<OrderJobData>,
    @InjectQueue(QueueName.Email)
    private readonly emailQueue: Queue<OrderJobData>,
    @InjectQueue(QueueName.Refunds)
    private readonly refundsQueue: Queue<OrderJobData>,
  ) {}

  async scheduleOrderExpiry(orderId: string, expiresAt: Date): Promise<void> {
    await this.add(this.expiryQueue, JobName.ExpireOrder, orderId, {
      delay: Math.max(0, expiresAt.getTime() - Date.now()),
    });
  }

  async enqueueOrderConfirmation(orderId: string): Promise<void> {
    await this.add(this.emailQueue, JobName.SendOrderConfirmation, orderId);
  }

  async enqueueRefund(orderId: string): Promise<void> {
    await this.add(this.refundsQueue, JobName.ProcessRefund, orderId, {
      delay: REFUND_PROCESSING_DELAY_MS,
    });
  }

  /** @throws Error when Redis doesn't accept the job within ENQUEUE_TIMEOUT_MS */
  private async add(
    queue: Queue<OrderJobData>,
    name: JobName,
    orderId: string,
    options: JobsOptions = {},
  ): Promise<void> {
    let timer: NodeJS.Timeout | undefined;

    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(
        () => reject(new Error(`Enqueue ${name} timed out (${queue.name})`)),
        ENQUEUE_TIMEOUT_MS,
      );
    });

    try {
      await Promise.race([
        queue.add(
          name,
          { orderId },
          { jobId: `${name}-${orderId}`, ...options },
        ),
        timeout,
      ]);
    } finally {
      clearTimeout(timer);
    }
  }
}
