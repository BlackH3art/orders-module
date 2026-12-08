import type { FC } from 'react';
import { CircleAlert } from 'lucide-react';
import { Link } from 'react-router';

import { useListProducts } from '@api/generated/endpoints/products/products.ts';
import { Alert, AlertDescription } from '@shadcn/alert.tsx';
import { Button } from '@shadcn/button.tsx';
import { Separator } from '@shadcn/separator.tsx';
import { Skeleton } from '@shadcn/skeleton.tsx';

import { MAX_LINE_QUANTITY } from '@constants/cart.constants.ts';
import { useCartQuote } from '@hooks/useCartQuote.ts';
import { useCustomer } from '@hooks/useCustomer.ts';
import { cn } from '@lib/utils.ts';
import { Paths } from '@router/paths.ts';
import { useCartStore } from '@stores/cart.store.ts';
import { getApiError } from '@utils/api-error.utils.ts';
import { formatMoney } from '@utils/money.utils.ts';
import { canAddUnit } from '@utils/product.utils.ts';

import { QuantityStepper } from './QuantityStepper.tsx';

interface CartPanelProps {
  onCheckout?: () => void;
}

export const CartPanel: FC<CartPanelProps> = ({ onCheckout }) => {
  const items = useCartStore((state) => state.items);
  const setQuantity = useCartStore((state) => state.setQuantity);
  const { data: products } = useListProducts();
  const { customer } = useCustomer();
  const quote = useCartQuote();

  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">Your cart is empty.</p>;
  }

  const currency = customer?.orderCurrency;
  const quoteError = getApiError(quote.error);
  const quoteLines = quote.isError ? undefined : quote.data?.lines;

  return (
    <div className="flex flex-col gap-4">
      <ul className={cn('flex flex-col gap-3', quote.isPlaceholderData && 'opacity-60')}>
        {items.map((item) => {
          const product = products?.find(({ id }) => id === item.productId);
          const line = quoteLines?.find(({ productId }) => productId === item.productId);
          const name = product?.name ?? 'Unavailable product';

          return (
            <li key={item.productId} className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{name}</p>
                {currency && line && (
                  <p className="text-xs text-muted-foreground">
                    {formatMoney(line.subtotalMinor, currency)}
                  </p>
                )}
                {currency && !line && quote.isLoading && <Skeleton className="mt-1 h-3 w-16" />}
              </div>
              <QuantityStepper
                label={name}
                quantity={item.quantity}
                canIncrement={
                  product !== undefined &&
                  item.quantity < MAX_LINE_QUANTITY &&
                  canAddUnit(product, item.quantity)
                }
                onChange={(quantity) => setQuantity(item.productId, quantity)}
              />
            </li>
          );
        })}
      </ul>

      <Separator />

      {!customer && (
        <p className="text-sm text-muted-foreground">Enter your email to see prices.</p>
      )}

      {quoteError && (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertDescription>{quoteError.message}</AlertDescription>
        </Alert>
      )}

      {currency && quote.data && !quote.isError && (
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Subtotal excl. VAT</span>
            <span className="font-semibold tabular-nums">
              {formatMoney(quote.data.subtotalMinor, currency)}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Discounts and VAT are applied at checkout.
          </p>
        </div>
      )}

      <Button
        nativeButton={false}
        render={<Link to={Paths.Checkout} onClick={onCheckout} />}
        className="w-full"
      >
        Review order
      </Button>
    </div>
  );
};
