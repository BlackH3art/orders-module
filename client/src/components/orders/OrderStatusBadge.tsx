import type { FC } from 'react';

import type { OrderStatus } from '@api/generated/models/index.ts';
import { Badge } from '@shadcn/badge.tsx';

import { ORDER_STATUS_BADGES } from '@constants/status.constants.ts';

interface OrderStatusBadgeProps {
  status: OrderStatus;
}

export const OrderStatusBadge: FC<OrderStatusBadgeProps> = ({ status }) => {
  const badge = ORDER_STATUS_BADGES[status];

  return (
    <Badge variant="outline" className={badge.tone}>
      {badge.label}
    </Badge>
  );
};
