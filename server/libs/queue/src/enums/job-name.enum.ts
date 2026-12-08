export const JobName = {
  ExpireOrder: 'expire-order',
  SweepOverdueOrders: 'sweep-overdue-orders',
  RelayOutbox: 'relay-outbox',
  SendOrderConfirmation: 'send-order-confirmation',
  ProcessRefund: 'process-refund',
  SweepPendingRefunds: 'sweep-pending-refunds',
} as const;
export type JobName = (typeof JobName)[keyof typeof JobName];
