import type {
  NotificationStatus,
  OrderStatus,
  PaymentStatus,
  RefundStatus,
} from '@api/generated/models/index.ts';

import { BADGE_TONES } from './badge.constants.ts';

interface StatusBadge {
  label: string;
  tone: string;
}

export const PAYMENT_STATUS_BADGES: Record<PaymentStatus, StatusBadge> = {
  pending: { label: 'Pending', tone: BADGE_TONES.info },
  paid: { label: 'Paid', tone: BADGE_TONES.success },
  expired: { label: 'Expired', tone: BADGE_TONES.neutral },
  refund_pending: { label: 'Refund pending', tone: BADGE_TONES.refund },
  refunded: { label: 'Refunded', tone: BADGE_TONES.refund },
};

/** Pending payment whose last attempt failed (the order stays payable). */
export const FAILED_PAYMENT_BADGE: StatusBadge = { label: 'Failed', tone: BADGE_TONES.danger };

export const ORDER_STATUS_BADGES: Record<OrderStatus, StatusBadge> = {
  awaiting_payment: { label: 'Awaiting payment', tone: BADGE_TONES.info },
  confirmed: { label: 'Confirmed', tone: BADGE_TONES.success },
  cancelled: { label: 'Cancelled', tone: BADGE_TONES.neutral },
  refunded: { label: 'Refunded', tone: BADGE_TONES.refund },
};

export const EMAIL_STATUS_BADGES: Record<NotificationStatus | 'queued', StatusBadge> = {
  queued: { label: 'Queued', tone: BADGE_TONES.info },
  pending: { label: 'Retrying', tone: BADGE_TONES.warning },
  sent: { label: 'Sent', tone: BADGE_TONES.success },
  failed: { label: 'Failed', tone: BADGE_TONES.danger },
};

export const REFUND_STATUS_BADGES: Record<RefundStatus, StatusBadge> = {
  pending: { label: 'Processing', tone: BADGE_TONES.refund },
  succeeded: { label: 'Refunded', tone: BADGE_TONES.refund },
  failed: { label: 'Failed', tone: BADGE_TONES.danger },
};
