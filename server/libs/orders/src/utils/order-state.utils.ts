import { OrderAction } from '../enums/order-action.enum';
import { OrderEventType } from '../enums/order-event-type.enum';
import type { OrderDetails, OrderEvent } from '../modules/orders/orders.types';

/**
 * Pure, derived views of an order's state. The server decides which actions are possible,
 * so clients render buttons from `allowedActions` instead of re-implementing the rules.
 */

/** pay: pending and not yet past expiresAt (the expiry job may lag); refund: paid. */
export function allowedActions(
  order: Pick<OrderDetails, 'paymentStatus' | 'expiresAt'>,
  now: Date,
): OrderAction[] {
  if (order.paymentStatus === 'pending' && now < order.expiresAt) {
    return [OrderAction.Pay];
  }
  if (order.paymentStatus === 'paid') return [OrderAction.Refund];
  return [];
}

/** Activity timeline built from the stored records, newest first. */
export function orderEvents(order: OrderDetails): OrderEvent[] {
  const events: OrderEvent[] = [
    {
      type: OrderEventType.OrderPlaced,
      at: order.createdAt,
      message: 'Order placed',
    },
  ];

  for (const attempt of order.paymentAttempts) {
    events.push(
      attempt.outcome === 'succeeded'
        ? {
            type: OrderEventType.PaymentSucceeded,
            at: attempt.createdAt,
            message: 'Payment succeeded',
          }
        : {
            type: OrderEventType.PaymentFailed,
            at: attempt.createdAt,
            message: attempt.failureReason
              ? `Payment failed: ${attempt.failureReason}`
              : 'Payment failed',
          },
    );
  }

  if (order.expiredAt) {
    events.push({
      type: OrderEventType.OrderExpired,
      at: order.expiredAt,
      message: 'Order expired: not paid within the payment window',
    });
  }

  for (const notification of order.notifications) {
    if (notification.status === 'sent' && notification.sentAt) {
      events.push({
        type: OrderEventType.EmailSent,
        at: notification.sentAt,
        message: `Confirmation email sent to ${notification.recipient}`,
      });
    } else if (notification.status === 'failed') {
      events.push({
        type: OrderEventType.EmailFailed,
        at: notification.updatedAt,
        message: 'Confirmation email could not be delivered',
      });
    }
  }

  const { refund } = order;
  if (refund) {
    events.push({
      type: OrderEventType.RefundRequested,
      at: refund.requestedAt,
      message: 'Full refund requested',
    });
    if (refund.processedAt && refund.status !== 'pending') {
      events.push(
        refund.status === 'succeeded'
          ? {
              type: OrderEventType.RefundCompleted,
              at: refund.processedAt,
              message: 'Refund completed',
            }
          : {
              type: OrderEventType.RefundFailed,
              at: refund.processedAt,
              message: 'Refund failed',
            },
      );
    }
  }

  return events.sort((a, b) => b.at.getTime() - a.at.getTime());
}
