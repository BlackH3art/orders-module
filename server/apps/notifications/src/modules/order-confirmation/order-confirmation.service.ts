import { Injectable } from '@nestjs/common';

import { DomainError, ErrorCode } from '@app/common';
import { PrismaService } from '@app/database';
import { OrdersService } from '@app/orders';

import type { ConfirmationResult } from './order-confirmation.types';

import { buildOrderConfirmationEmail } from '../../utils/order-confirmation-email.utils';
import { MailService } from '../mail/mail.service';

/**
 * Sends an order's confirmation email at most once per successful delivery. Delivery state
 * lives on the Notification (unique per order and type), never on the order, so an email
 * failure can't affect payment or order status.
 */
@Injectable()
export class OrderConfirmationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly orders: OrdersService,
    private readonly mail: MailService,
  ) {}

  /**
   * @param finalAttempt marks the notification `failed` if this attempt fails too
   * @throws the delivery error, so the queue retries the job
   */
  async send(
    orderId: string,
    { finalAttempt }: { finalAttempt: boolean },
  ): Promise<ConfirmationResult> {
    const order = await this.findOrder(orderId);

    if (!order || order.paidAt === null) return 'skipped';

    const message = buildOrderConfirmationEmail(order);

    const notification = await this.prisma.notification.upsert({
      where: { orderId_type: { orderId, type: 'order_confirmation' } },
      create: {
        orderId,
        type: 'order_confirmation',
        recipient: message.to,
        subject: message.subject,
        body: message.body,
      },
      update: {},
    });

    if (notification.status === 'sent') return 'already-sent';

    try {
      await this.mail.send(message);
    } catch (error) {
      await this.prisma.notification.update({
        where: { id: notification.id },
        data: {
          attempts: { increment: 1 },
          lastError: String(error),
          status: finalAttempt ? 'failed' : 'pending',
        },
      });

      throw error;
    }

    await this.prisma.notification.update({
      where: { id: notification.id },
      data: {
        status: 'sent',
        sentAt: new Date(),
        attempts: { increment: 1 },
        lastError: null,
      },
    });

    return 'sent';
  }

  private async findOrder(orderId: string) {
    try {
      return await this.orders.getById(orderId);
    } catch (error) {
      if (
        error instanceof DomainError &&
        error.code === ErrorCode.OrderNotFound
      ) {
        return null;
      }

      throw error;
    }
  }
}
