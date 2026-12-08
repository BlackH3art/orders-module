import type { FC } from 'react';

import type { PaymentStatus } from '@api/generated/models/index.ts';
import { Badge } from '@shadcn/badge.tsx';

import { FAILED_PAYMENT_BADGE, PAYMENT_STATUS_BADGES } from '@constants/status.constants.ts';

interface PaymentStatusBadgeProps {
  paymentStatus: PaymentStatus;
  lastAttemptFailed?: boolean;
}

export const PaymentStatusBadge: FC<PaymentStatusBadgeProps> = ({
  paymentStatus,
  lastAttemptFailed = false,
}) => {
  const badge =
    paymentStatus === 'pending' && lastAttemptFailed
      ? FAILED_PAYMENT_BADGE
      : PAYMENT_STATUS_BADGES[paymentStatus];

  return (
    <Badge variant="outline" className={badge.tone}>
      {badge.label}
    </Badge>
  );
};
