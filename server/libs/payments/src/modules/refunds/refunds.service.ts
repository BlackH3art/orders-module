import { Injectable, Logger } from '@nestjs/common';

import { isUniqueViolation, PrismaService } from '@app/database';
import {
  assertRefundable,
  OrdersService,
  type OrderReference,
} from '@app/orders';
import { QueueService } from '@app/queue';

import type { RefundResult } from './refunds.types';

import { RefundProviderService } from '../refund-provider/refund-provider.service';

@Injectable()
export class RefundsService {
  private readonly logger = new Logger(RefundsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly orders: OrdersService,
    private readonly queue: QueueService,
    private readonly provider: RefundProviderService,
  ) {}

  /**
   * Requests a full refund of a paid order: paid → refund_pending and a pending Refund
   * for the order total, in one transaction. Processing is asynchronous (worker job).
   * Naturally idempotent: an order has at most one refund, so a repeated request
   * returns the existing one.
   */
  async request(orderId: string): Promise<RefundResult> {
    const order = await this.orders.getById(orderId);

    if (order.refund) return { order, refund: order.refund, created: false };

    assertRefundable(order);

    try {
      const refund = await this.prisma.$transaction(async (tx) => {
        await this.orders.markRefundPending(tx, order.id);

        return tx.refund.create({
          data: {
            orderId: order.id,
            amountMinor: order.totalMinor,
            currency: order.currency,
          },
        });
      });

      await this.scheduleProcessing(order.id);

      return {
        order: await this.orders.getById(order.id),
        refund,
        created: true,
      };
    } catch (error) {
      if (isUniqueViolation(error)) {
        const existing = await this.orders.getById(order.id);

        if (existing.refund) {
          return { order: existing, refund: existing.refund, created: false };
        }
      }

      throw error;
    }
  }

  /**
   * Refunds the order through the (simulated) provider, then marks the refund succeeded and
   * the order refunded in one transaction. Guarded, so a duplicate job or a concurrent sweep
   * changes nothing. A provider failure is rethrown so the job is retried; after the last
   * attempt the refund is marked failed and the order stays refund_pending (needs support).
   *
   * @returns the refunded order, or null when there was no pending refund
   * @throws the provider error, so the queue retries the job
   */
  async process(
    orderId: string,
    { finalAttempt }: { finalAttempt: boolean },
    now = new Date(),
  ): Promise<OrderReference | null> {
    const refund = await this.prisma.refund.findUnique({ where: { orderId } });

    if (!refund || refund.status !== 'pending') return null;

    try {
      await this.provider.refund(refund);
    } catch (error) {
      if (finalAttempt) {
        await this.prisma.refund.updateMany({
          where: { id: refund.id, status: 'pending' },
          data: {
            status: 'failed',
            failureReason: String(error),
            processedAt: now,
          },
        });
      }

      throw error;
    }

    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.refund.updateMany({
        where: { id: refund.id, status: 'pending' },
        data: { status: 'succeeded', processedAt: now },
      });

      if (count === 0) return null;

      return this.orders.completeRefund(tx, orderId, now);
    });
  }

  /** Orders whose refund has been pending since before `requestedBefore` (for the sweep). */
  async findPendingOrderIds(
    requestedBefore: Date,
    limit: number,
  ): Promise<string[]> {
    const refunds = await this.prisma.refund.findMany({
      where: { status: 'pending', requestedAt: { lte: requestedBefore } },
      select: { orderId: true },
      orderBy: { requestedAt: 'asc' },
      take: limit,
    });

    return refunds.map((refund) => refund.orderId);
  }

  /** A failure only delays processing: the worker's sweep picks up pending refunds. */
  private async scheduleProcessing(orderId: string): Promise<void> {
    try {
      await this.queue.enqueueRefund(orderId);
    } catch (error) {
      this.logger.warn(
        `Could not enqueue refund of order ${orderId}; the sweep will process it: ${String(error)}`,
      );
    }
  }
}
