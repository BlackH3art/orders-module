import type { FC } from 'react';
import { CircleAlert, Clock } from 'lucide-react';

import type { ErrorResponse, Quote } from '@api/generated/models/index.ts';
import { Alert, AlertDescription } from '@shadcn/alert.tsx';
import { Button } from '@shadcn/button.tsx';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@shadcn/card.tsx';
import { Separator } from '@shadcn/separator.tsx';
import { Skeleton } from '@shadcn/skeleton.tsx';

import { COUNTRY_LABELS } from '@constants/labels.constants.ts';
import { cn } from '@lib/utils.ts';
import { formatMoney, formatRateBps } from '@utils/money.utils.ts';

import { OrderSummaryRow } from './OrderSummaryRow.tsx';

interface OrderSummaryProps {
  quote: Quote | undefined;
  isLoading: boolean;
  isStale: boolean;
  error: ErrorResponse | undefined;
  itemCount: number;
  canPlaceOrder: boolean;
  isPlacing: boolean;
  onPlaceOrder: () => void;
}

export const OrderSummary: FC<OrderSummaryProps> = ({
  quote,
  isLoading,
  isStale,
  error,
  itemCount,
  canPlaceOrder,
  isPlacing,
  onPlaceOrder,
}) => {
  const money = (amountMinor: number) => (quote ? formatMoney(amountMinor, quote.currency) : '');

  return (
    <Card>
      <CardHeader>
        <CardTitle>Order summary</CardTitle>
      </CardHeader>

      <CardContent className="flex flex-col gap-3">
        {error && (
          <Alert variant="destructive">
            <CircleAlert />
            <AlertDescription>{error.message}</AlertDescription>
          </Alert>
        )}

        {isLoading && (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 5 }, (_, index) => (
              <Skeleton key={index} className="h-4 w-full" />
            ))}
          </div>
        )}

        {quote && !error && (
          <div className={cn('flex flex-col gap-2', isStale && 'opacity-60')}>
            <OrderSummaryRow
              label={`Subtotal (${itemCount} ${itemCount === 1 ? 'item' : 'items'})`}
              value={money(quote.subtotalMinor)}
            />
            {quote.coupon && (
              <OrderSummaryRow
                label={`Discount (${quote.coupon.code})`}
                value={`−${money(quote.discountMinor)}`}
                className="text-emerald-400"
              />
            )}
            <OrderSummaryRow label="Net" value={money(quote.netMinor)} />
            <OrderSummaryRow
              label={`VAT ${formatRateBps(quote.vatRateBps)} (${COUNTRY_LABELS[quote.deliveryCountry]})`}
              value={money(quote.vatMinor)}
            />
            <Separator />
            <OrderSummaryRow
              label={<span className="font-semibold">Total</span>}
              value={money(quote.totalMinor)}
              className="text-base font-semibold"
            />
            <p className="text-xs text-muted-foreground">
              Prices in {quote.currency}. Discount applies before VAT.
            </p>
          </div>
        )}
      </CardContent>

      <CardFooter className="flex flex-col gap-3">
        <Button
          className="w-full"
          disabled={!canPlaceOrder || isPlacing}
          onClick={onPlaceOrder}
        >
          {isPlacing ? 'Placing order…' : 'Place order'}
        </Button>
        <p className="flex gap-2 text-xs text-muted-foreground">
          <Clock className="mt-px size-3.5 shrink-0" />
          After you place the order you have 10 minutes to pay. Unpaid orders expire
          automatically.
        </p>
      </CardFooter>
    </Card>
  );
};
