import { useEffect, useEffectEvent, type FC } from 'react';

import { useNow } from '@hooks/useNow.ts';
import { formatCountdown } from '@utils/date.utils.ts';

interface PaymentCountdownProps {
  expiresAt: string;
  onElapsed: () => void;
}

export const PaymentCountdown: FC<PaymentCountdownProps> = ({ expiresAt, onElapsed }) => {
  const now = useNow(1_000);
  const remainingMs = new Date(expiresAt).getTime() - now;
  const elapsed = remainingMs <= 0;

  const handleElapsed = useEffectEvent(onElapsed);

  useEffect(() => {
    if (elapsed) handleElapsed();
  }, [elapsed]);

  return (
    <span className="font-semibold tabular-nums" aria-live="polite">
      {formatCountdown(remainingMs)}
    </span>
  );
};
