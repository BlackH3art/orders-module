/** Kinds of entries in an order's activity timeline. */
export const OrderEventType = {
  OrderPlaced: 'order_placed',
  PaymentFailed: 'payment_failed',
  PaymentSucceeded: 'payment_succeeded',
  OrderExpired: 'order_expired',
  EmailSent: 'email_sent',
  EmailFailed: 'email_failed',
  RefundRequested: 'refund_requested',
  RefundCompleted: 'refund_completed',
  RefundFailed: 'refund_failed',
} as const;
export type OrderEventType =
  (typeof OrderEventType)[keyof typeof OrderEventType];
