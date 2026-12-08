import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger, type OnApplicationBootstrap } from '@nestjs/common';
import type { Job, Queue } from 'bullmq';

import { OrdersService } from '@app/orders';
import {
  EXPIRY_SWEEP_INTERVAL_MS,
  JobName,
  QueueName,
  SWEEP_BATCH_SIZE,
  type OrderJobData,
} from '@app/queue';

/**
 * Expires unpaid orders 10 minutes after creation, independently of any client:
 * - `expire-order`: delayed job scheduled by the API for each order's expiresAt
 * - `sweep-overdue-orders`: repeatable safety net for jobs that were missed (Redis
 *   unavailable at order creation, lost data); BullMQ runs one sweep at a time across instances
 */
@Processor(QueueName.PaymentExpiry)
export class PaymentExpiryProcessor
  extends WorkerHost
  implements OnApplicationBootstrap
{
  private readonly logger = new Logger(PaymentExpiryProcessor.name);

  constructor(
    private readonly orders: OrdersService,
    @InjectQueue(QueueName.PaymentExpiry)
    private readonly queue: Queue<OrderJobData>,
  ) {
    super();
  }

  async onApplicationBootstrap(): Promise<void> {
    await this.queue.upsertJobScheduler(
      JobName.SweepOverdueOrders,
      { every: EXPIRY_SWEEP_INTERVAL_MS },
      { name: JobName.SweepOverdueOrders },
    );
  }

  /** @returns how many orders were expired */
  async process(job: Job<OrderJobData>): Promise<number> {
    if (job.name === JobName.SweepOverdueOrders) return this.sweep();

    return (await this.expire(job.data.orderId)) ? 1 : 0;
  }

  private async expire(orderId: string): Promise<boolean> {
    const expired = await this.orders.expire(orderId);

    if (expired) {
      this.logger.log(
        `Order ORD-${expired.number} expired: not paid in time, stock released`,
      );
    }

    return expired !== null;
  }

  private async sweep(): Promise<number> {
    const ids = await this.orders.findOverdueIds(new Date(), SWEEP_BATCH_SIZE);
    let expired = 0;

    for (const id of ids) {
      if (await this.expire(id)) expired++;
    }

    if (expired > 0) {
      this.logger.log(`Sweep expired ${expired} overdue order(s)`);
    }

    return expired;
  }
}
