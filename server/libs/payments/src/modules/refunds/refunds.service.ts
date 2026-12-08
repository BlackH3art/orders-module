import { Injectable } from '@nestjs/common';

import { isUniqueViolation, PrismaService } from '@app/database';
import { assertRefundable, OrdersService } from '@app/orders';

import type { RefundResult } from './refunds.types';

@Injectable()
export class RefundsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly orders: OrdersService,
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
}
