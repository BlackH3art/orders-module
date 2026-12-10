import type { FC } from 'react';

import type { Order } from '@api/generated/models/index.ts';
import { Button } from '@shadcn/button.tsx';
import { Card, CardContent, CardHeader, CardTitle } from '@shadcn/card.tsx';

import { useOrderActions } from '@hooks/useOrderActions.ts';
import { formatMoney } from '@utils/money.utils.ts';

import { RefundDialog } from './RefundDialog.tsx';

interface OrderActionsCardProps {
  order: Order;
}

export const OrderActionsCard: FC<OrderActionsCardProps> = ({ order }) => {
  const { pay, requestRefund, isPending } = useOrderActions(order.id);
  const canPay = order.allowedActions.includes('pay');
  const canRefund = order.allowedActions.includes('refund');

  return (
    <Card>
      <CardHeader>
        <CardTitle>Actions</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        {canPay && (
          <>
            <Button disabled={isPending} onClick={() => pay('succeeded')}>
              Simulate successful payment
            </Button>
            <Button
              variant="outline"
              className="border-red-900 text-red-400 hover:bg-red-950 hover:text-red-300"
              disabled={isPending}
              onClick={() => pay('failed')}
            >
              Simulate failed payment
            </Button>
          </>
        )}

        {canRefund && (
          <RefundDialog
            amount={formatMoney(order.totalMinor, order.currency)}
            disabled={isPending}
            onConfirm={requestRefund}
          />
        )}

        {!canPay && !canRefund && (
          <p className="text-sm text-muted-foreground">No actions available for this order.</p>
        )}
      </CardContent>
    </Card>
  );
};
