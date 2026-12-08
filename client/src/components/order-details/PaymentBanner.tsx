import type { FC } from 'react';
import { CircleAlert, Clock, Hourglass } from 'lucide-react';
import { Link } from 'react-router';

import type { Order } from '@api/generated/models/index.ts';
import { Button } from '@shadcn/button.tsx';

import { cn } from '@lib/utils.ts';
import { Paths } from '@router/paths.ts';

import { PaymentCountdown } from './PaymentCountdown.tsx';

interface PaymentBannerProps {
  order: Order;
  onCountdownElapsed: () => void;
}

export const PaymentBanner: FC<PaymentBannerProps> = ({ order, onCountdownElapsed }) => {
  if (order.paymentStatus === 'expired') {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/40 px-4 py-3 text-sm">
        <p className="flex gap-2">
          <Hourglass className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          This order expired. It wasn't paid within 10 minutes, so it was cancelled and no
          payment was taken.
        </p>
        <Button size="sm" variant="outline" nativeButton={false} render={<Link to={Paths.Products} />}>
          Start a new order
        </Button>
      </div>
    );
  }

  if (order.paymentStatus !== 'pending') return null;

  const failed = order.lastPaymentAttempt?.outcome === 'failed';
  const Icon = failed ? CircleAlert : Clock;

  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm',
        failed
          ? 'border-red-500/40 bg-red-500/10 text-red-200'
          : 'border-amber-500/40 bg-amber-500/10 text-amber-200',
      )}
    >
      <p className="flex gap-2">
        <Icon className="mt-0.5 size-4 shrink-0" />
        {failed
          ? 'Payment failed. Try again before the order expires.'
          : 'Waiting for payment.'}
      </p>
      <p>
        Expires in{' '}
        <PaymentCountdown expiresAt={order.expiresAt} onElapsed={onCountdownElapsed} />
      </p>
    </div>
  );
};
