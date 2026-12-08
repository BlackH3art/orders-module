import type { FC } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router';

import type { Order } from '@api/generated/models/index.ts';

import { OrderStatusBadge } from '@components/orders/OrderStatusBadge.tsx';
import { PaymentStatusBadge } from '@components/orders/PaymentStatusBadge.tsx';
import { COUNTRY_LABELS } from '@constants/labels.constants.ts';
import { Paths } from '@router/paths.ts';
import { formatDateTime } from '@utils/date.utils.ts';

interface OrderHeaderProps {
  order: Order;
}

export const OrderHeader: FC<OrderHeaderProps> = ({ order }) => {
  return (
    <div className="flex flex-col gap-3">
      <Link
        to={Paths.Orders}
        className="flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Orders
      </Link>

      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold">Order {order.reference}</h1>
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          Order <OrderStatusBadge status={order.status} />
          Payment{' '}
          <PaymentStatusBadge
            paymentStatus={order.paymentStatus}
            lastAttemptFailed={order.lastPaymentAttempt?.outcome === 'failed'}
          />
        </div>
      </div>

      <p className="text-sm text-muted-foreground">
        Placed {formatDateTime(order.createdAt)} · {order.customer.email} ·{' '}
        {COUNTRY_LABELS[order.deliveryCountry]} · {order.currency}
      </p>
    </div>
  );
};
