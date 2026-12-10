import type { FC } from 'react';
import { generatePath, Link } from 'react-router';

import type { OrderSummary } from '@api/generated/models/index.ts';
import { Button } from '@shadcn/button.tsx';
import { Skeleton } from '@shadcn/skeleton.tsx';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@shadcn/table.tsx';

import { Paths } from '@router/paths.ts';
import { formatDateTime } from '@utils/date.utils.ts';
import { formatMoney } from '@utils/money.utils.ts';

import { OrderStatusBadge } from './OrderStatusBadge.tsx';
import { PaymentStatusBadge } from './PaymentStatusBadge.tsx';
import { PaymentTimeLeft } from './PaymentTimeLeft.tsx';

const COLUMNS = 8;

interface OrdersTableProps {
  orders: OrderSummary[] | undefined;
  isLoading: boolean;
}

export const OrdersTable: FC<OrdersTableProps> = ({ orders, isLoading }) => {
  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <Table className="min-w-[760px]">
        <TableHeader>
          <TableRow>
            <TableHead>Order</TableHead>
            <TableHead>Placed</TableHead>
            <TableHead>Customer</TableHead>
            <TableHead className="text-right">Items</TableHead>
            <TableHead className="text-right">Total</TableHead>
            <TableHead>Order</TableHead>
            <TableHead>Payment</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>

        <TableBody>
          {isLoading &&
            Array.from({ length: 5 }, (_, row) => (
              <TableRow key={row}>
                {Array.from({ length: COLUMNS }, (_, cell) => (
                  <TableCell key={cell}>
                    <Skeleton className="h-4 w-full" />
                  </TableCell>
                ))}
              </TableRow>
            ))}

          {orders?.length === 0 && (
            <TableRow>
              <TableCell colSpan={COLUMNS} className="py-10 text-center text-muted-foreground">
                No orders match these filters.
              </TableCell>
            </TableRow>
          )}

          {orders?.map((order) => {
            const detailsPath = generatePath(Paths.OrderDetails, { id: order.id });

            return (
              <TableRow key={order.id}>
                <TableCell>
                  <Link to={detailsPath} className="font-medium hover:underline">
                    {order.reference}
                  </Link>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {formatDateTime(order.createdAt)}
                </TableCell>
                <TableCell className="text-muted-foreground">{order.customerEmail}</TableCell>
                <TableCell className="text-right tabular-nums">{order.itemCount}</TableCell>
                <TableCell className="text-right font-medium tabular-nums">
                  {formatMoney(order.totalMinor, order.currency)}
                </TableCell>
                <TableCell>
                  <OrderStatusBadge status={order.status} />
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <PaymentStatusBadge
                      paymentStatus={order.paymentStatus}
                      lastAttemptFailed={order.lastPaymentOutcome === 'failed'}
                    />
                    {order.paymentStatus === 'pending' && (
                      <PaymentTimeLeft expiresAt={order.expiresAt} />
                    )}
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="outline"
                    size="sm"
                    nativeButton={false}
                    render={<Link to={detailsPath} />}
                  >
                    View
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
};
