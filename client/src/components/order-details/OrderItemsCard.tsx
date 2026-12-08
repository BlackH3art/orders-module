import type { FC } from 'react';

import type { Order } from '@api/generated/models/index.ts';
import { Card, CardContent, CardHeader, CardTitle } from '@shadcn/card.tsx';
import { Separator } from '@shadcn/separator.tsx';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@shadcn/table.tsx';

import { OrderSummaryRow } from '@components/checkout/OrderSummaryRow.tsx';
import { CATEGORY_LABELS, COUNTRY_LABELS, UNCATEGORISED_LABEL } from '@constants/labels.constants.ts';
import { formatMoney, formatRateBps } from '@utils/money.utils.ts';

interface OrderItemsCardProps {
  order: Order;
}

export const OrderItemsCard: FC<OrderItemsCardProps> = ({ order }) => {
  const money = (amountMinor: number) => formatMoney(amountMinor, order.currency);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Items</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="overflow-x-auto">
          <Table className="min-w-[520px]">
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead className="text-right">Unit price</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead className="text-right">Line total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {order.lines.map((line) => (
                <TableRow key={line.productId}>
                  <TableCell>
                    <p className="font-medium">{line.productName}</p>
                    <p className="text-xs text-muted-foreground">
                      {line.productCategory
                        ? CATEGORY_LABELS[line.productCategory]
                        : UNCATEGORISED_LABEL}
                      {line.discountMinor > 0 && order.coupon && (
                        <span className="text-emerald-400">
                          {' '}
                          · {order.coupon.code} −{money(line.discountMinor)}
                        </span>
                      )}
                    </p>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {money(line.unitPriceMinor)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{line.quantity}</TableCell>
                  <TableCell className="text-right font-medium tabular-nums">
                    {money(line.subtotalMinor)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <div className="ml-auto flex w-full max-w-xs flex-col gap-2">
          <OrderSummaryRow label="Subtotal" value={money(order.subtotalMinor)} />
          {order.coupon && (
            <OrderSummaryRow
              label={`Discount (${order.coupon.code})`}
              value={`−${money(order.discountMinor)}`}
              className="text-emerald-400"
            />
          )}
          <OrderSummaryRow label="Net" value={money(order.netMinor)} />
          <OrderSummaryRow
            label={`VAT ${formatRateBps(order.vatRateBps)} (${COUNTRY_LABELS[order.deliveryCountry]})`}
            value={money(order.vatMinor)}
          />
          <Separator />
          <OrderSummaryRow
            label="Total"
            value={money(order.totalMinor)}
            className="text-base font-semibold"
          />
        </div>
      </CardContent>
    </Card>
  );
};
