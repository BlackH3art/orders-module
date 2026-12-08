/** BullMQ queues. Each one is consumed by exactly one app (see server/CLAUDE.md). */
export const QueueName = {
  /** worker: delayed per-order expiry jobs + the overdue sweep */
  PaymentExpiry: 'payment-expiry',
  /** worker: relays the transactional outbox to the email queue */
  Outbox: 'outbox',
  /** notifications: confirmation emails, retried with backoff */
  Email: 'email',
  /** worker: simulated refund processing + the pending-refund sweep */
  Refunds: 'refunds',
} as const;
export type QueueName = (typeof QueueName)[keyof typeof QueueName];
