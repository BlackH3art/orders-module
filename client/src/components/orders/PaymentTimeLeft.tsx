import type { FC } from 'react';

import { useNow } from '@hooks/useNow.ts';
import { minutesUntil } from '@utils/date.utils.ts';

interface PaymentTimeLeftProps {
  expiresAt: string;
}

export const PaymentTimeLeft: FC<PaymentTimeLeftProps> = ({ expiresAt }) => {
  const now = useNow(15_000);
  const minutes = minutesUntil(expiresAt, now);

  return (
    <span className="text-xs text-amber-300">
      {minutes > 0 ? `${minutes} min left` : 'Expiring…'}
    </span>
  );
};
