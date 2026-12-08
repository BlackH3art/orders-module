import { DomainError, ErrorCode } from '@app/common';

import type { OrderDetails } from '../modules/orders/orders.types';

type OrderState = Pick<OrderDetails, 'id' | 'paymentStatus' | 'expiresAt'>;

/** @throws DomainError ORDER_EXPIRED once the payment deadline has passed, even before the expiry job runs */
export function assertPayable(order: OrderState, now: Date): void {
  const expired =
    order.paymentStatus === 'expired' ||
    (order.paymentStatus === 'pending' && now >= order.expiresAt);

  if (expired) {
    throw new DomainError(
      ErrorCode.OrderExpired,
      'The payment window for this order has closed',
      { id: order.id, expiresAt: order.expiresAt },
    );
  }

  if (order.paymentStatus !== 'pending') {
    throw new DomainError(
      ErrorCode.InvalidStatusTransition,
      `An order with payment status "${order.paymentStatus}" cannot be paid`,
      { id: order.id, paymentStatus: order.paymentStatus },
    );
  }
}

export function assertRefundable(order: OrderState): void {
  if (order.paymentStatus !== 'paid') {
    throw new DomainError(
      ErrorCode.InvalidStatusTransition,
      `An order with payment status "${order.paymentStatus}" cannot be refunded`,
      { id: order.id, paymentStatus: order.paymentStatus },
    );
  }
}
