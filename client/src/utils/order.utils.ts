import type { Order } from '@api/generated/models/index.ts';

/**
 * Whether the server is still working on the order in the background (payment expiry,
 * refund processing, confirmation email), so its details should be polled.
 */
export const isOrderSettling = (order: Order): boolean => {
  if (order.paymentStatus === 'pending' || order.paymentStatus === 'refund_pending') {
    return true;
  }

  return order.paymentStatus === 'paid' && order.emailStatus !== 'sent' && order.emailStatus !== 'failed';
};
