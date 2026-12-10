import { PaymentStatus } from '@api/generated/models/index.ts';

export const ORDERS_PAGE_SIZE = 20;

export const ORDERS_REFETCH_INTERVAL_MS = 10_000;

export const PAYMENT_STATUS_FILTERS: { value: PaymentStatus | undefined; label: string }[] = [
  { value: undefined, label: 'All' },
  { value: PaymentStatus.pending, label: 'Pending' },
  { value: PaymentStatus.paid, label: 'Paid' },
  { value: PaymentStatus.expired, label: 'Expired' },
  { value: PaymentStatus.refund_pending, label: 'Refund pending' },
  { value: PaymentStatus.refunded, label: 'Refunded' },
];

export const ORDER_POLL_INTERVAL_MS = 5_000;
