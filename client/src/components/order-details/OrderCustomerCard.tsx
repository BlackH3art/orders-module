import type { FC } from 'react';

import type { Order } from '@api/generated/models/index.ts';
import { Card, CardContent, CardHeader, CardTitle } from '@shadcn/card.tsx';

import { COUNTRY_LABELS } from '@constants/labels.constants.ts';

interface OrderCustomerCardProps {
  order: Order;
}

export const OrderCustomerCard: FC<OrderCustomerCardProps> = ({ order }) => {
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>Customer</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-0.5 text-sm">
        <p className="font-medium">{order.customer.name}</p>
        <p className="text-muted-foreground">{order.customer.email}</p>
        <p className="text-muted-foreground">
          {COUNTRY_LABELS[order.deliveryCountry]} · {order.currency}
        </p>
      </CardContent>
    </Card>
  );
};
