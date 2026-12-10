import type { FC } from 'react';
import { Link, useParams } from 'react-router';

import { useGetOrder } from '@api/generated/endpoints/orders/orders.ts';
import { Button } from '@shadcn/button.tsx';
import { Card, CardContent } from '@shadcn/card.tsx';
import { Skeleton } from '@shadcn/skeleton.tsx';

import { EmailStatusCard } from '@components/order-details/EmailStatusCard.tsx';
import { OrderActionsCard } from '@components/order-details/OrderActionsCard.tsx';
import { OrderActivity } from '@components/order-details/OrderActivity.tsx';
import { OrderCustomerCard } from '@components/order-details/OrderCustomerCard.tsx';
import { OrderHeader } from '@components/order-details/OrderHeader.tsx';
import { OrderItemsCard } from '@components/order-details/OrderItemsCard.tsx';
import { PaymentBanner } from '@components/order-details/PaymentBanner.tsx';
import { RefundCard } from '@components/order-details/RefundCard.tsx';
import { ORDER_POLL_INTERVAL_MS } from '@constants/orders.constants.ts';
import { Paths } from '@router/paths.ts';
import { isClientError } from '@utils/api-error.utils.ts';
import { isOrderSettling } from '@utils/order.utils.ts';

export const OrderDetailsPage: FC = () => {
  const { id = '' } = useParams<{ id: string }>();
  const order = useGetOrder(id, {
    query: {
      refetchInterval: ({ state }) =>
        state.data && isOrderSettling(state.data) ? ORDER_POLL_INTERVAL_MS : false,
    },
  });

  if (order.isLoading) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-16 w-full max-w-md" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!order.data) {
    const notFound = isClientError(order.error);

    return (
      <Card className="mx-auto max-w-md">
        <CardContent className="flex flex-col items-start gap-3">
          <h1 className="text-xl font-semibold">
            {notFound ? 'Order not found' : "Couldn't load the order"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {notFound
              ? 'Check the link, or find the order in your orders list.'
              : 'Please try again in a moment.'}
          </p>
          <Button nativeButton={false} render={<Link to={Paths.Orders} />}>
            Go to orders
          </Button>
        </CardContent>
      </Card>
    );
  }

  const data = order.data;

  return (
    <div className="flex flex-col gap-6">
      <OrderHeader order={data} />

      <PaymentBanner order={data} onCountdownElapsed={() => void order.refetch()} />

      <div className="flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-6">
          <OrderItemsCard order={data} />
          <OrderActivity events={data.events} />
        </div>

        <aside className="flex flex-[1_1_300px] flex-col gap-6">
          <OrderActionsCard order={data} />
          {data.refund && <RefundCard refund={data.refund} currency={data.currency} />}
          {data.paidAt && <EmailStatusCard emailStatus={data.emailStatus} />}
          <OrderCustomerCard order={data} />
        </aside>
      </div>
    </div>
  );
};
