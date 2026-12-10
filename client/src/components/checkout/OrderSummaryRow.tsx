import type { FC, ReactNode } from 'react';

import { cn } from '@lib/utils.ts';

interface OrderSummaryRowProps {
  label: ReactNode;
  value: string;
  className?: string;
}

export const OrderSummaryRow: FC<OrderSummaryRowProps> = ({ label, value, className }) => {
  return (
    <div className={cn('flex items-center justify-between gap-3 text-sm', className)}>
      <span>{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  );
};
