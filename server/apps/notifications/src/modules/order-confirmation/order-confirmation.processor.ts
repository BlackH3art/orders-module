import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import type { Job } from 'bullmq';

import { QueueName, type OrderJobData } from '@app/queue';

import { OrderConfirmationService } from './order-confirmation.service';
import type { ConfirmationResult } from './order-confirmation.types';

/**
 * Consumes the email queue. A failed delivery throws, so BullMQ retries it with exponential
 * backoff; after the last attempt the job stays in the failed set (dead-letter) and the
 * notification is marked failed.
 */
@Processor(QueueName.Email)
export class OrderConfirmationProcessor extends WorkerHost {
  private readonly logger = new Logger(OrderConfirmationProcessor.name);

  constructor(private readonly confirmations: OrderConfirmationService) {
    super();
  }

  async process(job: Job<OrderJobData>): Promise<ConfirmationResult> {
    const attempt = job.attemptsMade + 1;
    const maxAttempts = job.opts.attempts ?? 1;

    try {
      return await this.confirmations.send(job.data.orderId, {
        finalAttempt: attempt >= maxAttempts,
      });
    } catch (error) {
      this.logger.warn(
        `Confirmation email for order ${job.data.orderId} failed (attempt ${attempt}/${maxAttempts}): ${String(error)}`,
      );

      throw error;
    }
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job<OrderJobData>): void {
    if (job.attemptsMade >= (job.opts.attempts ?? 1)) {
      this.logger.error(
        `Confirmation email for order ${job.data.orderId} gave up after ${job.attemptsMade} attempts; kept in the failed set`,
      );
    }
  }
}
