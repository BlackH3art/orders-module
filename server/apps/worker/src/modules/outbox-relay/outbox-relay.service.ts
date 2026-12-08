import { Injectable, Logger } from '@nestjs/common';

import { PrismaService, type OutboxEvent } from '@app/database';
import { QueueService } from '@app/queue';

/**
 * Transactional outbox relay: events are written in the same transaction as the state
 * change (e.g. order_paid with the payment) and published here, so none is lost between
 * a DB commit and a Redis enqueue. Delivery is at-least-once; consumers are idempotent.
 */
@Injectable()
export class OutboxRelayService {
  private readonly logger = new Logger(OutboxRelayService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly queue: QueueService,
  ) {}

  /** @returns how many events were published */
  async relayBatch(limit: number): Promise<number> {
    const events = await this.prisma.outboxEvent.findMany({
      where: { publishedAt: null },
      orderBy: { createdAt: 'asc' },
      take: limit,
    });

    let published = 0;

    for (const event of events) {
      if (await this.relay(event)) published++;
    }

    return published;
  }

  private async relay(event: OutboxEvent): Promise<boolean> {
    try {
      await this.publish(event);

      await this.prisma.outboxEvent.update({
        where: { id: event.id },
        data: {
          publishedAt: new Date(),
          attempts: { increment: 1 },
          lastError: null,
        },
      });

      return true;
    } catch (error) {
      await this.prisma.outboxEvent.update({
        where: { id: event.id },
        data: { attempts: { increment: 1 }, lastError: String(error) },
      });

      this.logger.warn(
        `Outbox event ${event.id} not relayed, will retry: ${String(error)}`,
      );

      return false;
    }
  }

  private async publish(event: OutboxEvent): Promise<void> {
    switch (event.type) {
      case 'order_paid':
        await this.queue.enqueueOrderConfirmation(event.aggregateId);
        return;
    }
  }
}
