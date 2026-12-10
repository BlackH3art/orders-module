import type { FC } from 'react';
import { keepPreviousData } from '@tanstack/react-query';
import { CircleAlert } from 'lucide-react';
import { Link } from 'react-router';

import { useListOrders } from '@api/generated/endpoints/orders/orders.ts';
import { Alert, AlertDescription, AlertTitle } from '@shadcn/alert.tsx';
import { Button } from '@shadcn/button.tsx';

import { OrdersFilters } from '@components/orders/OrdersFilters.tsx';
import { OrdersPagination } from '@components/orders/OrdersPagination.tsx';
import { OrdersTable } from '@components/orders/OrdersTable.tsx';
import {
  ORDERS_PAGE_SIZE,
  ORDERS_REFETCH_INTERVAL_MS,
} from '@constants/orders.constants.ts';
import { useOrdersFilters } from '@hooks/useOrdersFilters.ts';
import { Paths } from '@router/paths.ts';
import { getApiError } from '@utils/api-error.utils.ts';

export const OrdersPage: FC = () => {
  const { filters, setFilters } = useOrdersFilters();
  const orders = useListOrders(
    {
      email: filters.email,
      paymentStatus: filters.paymentStatus,
      page: filters.page,
      pageSize: ORDERS_PAGE_SIZE,
    },
    {
      query: {
        enabled: filters.email !== '',
        refetchInterval: ORDERS_REFETCH_INTERVAL_MS,
        placeholderData: keepPreviousData,
      },
    },
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Orders</h1>
        <Button nativeButton={false} render={<Link to={Paths.Products} />}>
          New order
        </Button>
      </div>

      <OrdersFilters
        key={filters.email}
        email={filters.email}
        paymentStatus={filters.paymentStatus}
        onEmailChange={(email) => setFilters({ email })}
        onPaymentStatusChange={(paymentStatus) => setFilters({ paymentStatus })}
      />

      {filters.email === '' ? (
        <p className="text-sm text-muted-foreground">
          Enter a customer email to see their orders.
        </p>
      ) : (
        <>
          {orders.isError && (
            <Alert variant="destructive">
              <CircleAlert />
              <AlertTitle>Couldn't load orders</AlertTitle>
              <AlertDescription>
                {getApiError(orders.error)?.message ?? 'Please try again in a moment.'}
              </AlertDescription>
            </Alert>
          )}

          <OrdersTable orders={orders.data?.items} isLoading={orders.isLoading} />

          {orders.data && (
            <OrdersPagination
              page={orders.data.page}
              pageSize={orders.data.pageSize}
              total={orders.data.total}
              onPageChange={(page) => setFilters({ ...filters, page })}
            />
          )}
        </>
      )}
    </div>
  );
};
