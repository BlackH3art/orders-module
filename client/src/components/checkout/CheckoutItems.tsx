import type { FC } from 'react';
import { Trash2 } from 'lucide-react';

import type { Currency, Product, QuoteLine } from '@api/generated/models/index.ts';
import { Button } from '@shadcn/button.tsx';
import { Skeleton } from '@shadcn/skeleton.tsx';

import { QuantityStepper } from '@components/cart/QuantityStepper.tsx';
import { MAX_LINE_QUANTITY } from '@constants/cart.constants.ts';
import { CATEGORY_LABELS, UNCATEGORISED_LABEL } from '@constants/labels.constants.ts';
import { useCartStore } from '@stores/cart.store.ts';
import { formatMoney } from '@utils/money.utils.ts';
import { canAddUnit } from '@utils/product.utils.ts';

interface CheckoutItemsProps {
  products: Product[] | undefined;
  /** Lines of the current quote; amounts are the server's. */
  quoteLines: QuoteLine[] | undefined;
  currency: Currency | undefined;
}

export const CheckoutItems: FC<CheckoutItemsProps> = ({ products, quoteLines, currency }) => {
  const items = useCartStore((state) => state.items);
  const setQuantity = useCartStore((state) => state.setQuantity);
  const remove = useCartStore((state) => state.remove);

  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col divide-y divide-border">
        {items.map((item) => {
          const product = products?.find(({ id }) => id === item.productId);
          const line = quoteLines?.find(({ productId }) => productId === item.productId);
          const name = product?.name ?? 'Unavailable product';

          return (
            <li key={item.productId} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
              <div className="min-w-40 flex-1">
                <p className="font-medium">{name}</p>
                <p className="text-sm text-muted-foreground">
                  {product?.category ? CATEGORY_LABELS[product.category] : UNCATEGORISED_LABEL}
                  {currency && line && (
                    <> · {formatMoney(line.unitPriceMinor, currency)} excl. VAT</>
                  )}
                </p>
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

              <div className="w-24 text-right font-medium tabular-nums">
                {currency && line ? (
                  formatMoney(line.subtotalMinor, currency)
                ) : currency ? (
                  <Skeleton className="ml-auto h-4 w-16" />
                ) : null}
              </div>

              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Remove ${name}`}
                onClick={() => remove(item.productId)}
              >
                <Trash2 />
              </Button>
            </li>
          );
        })}
      </ul>

      <p className="text-xs text-muted-foreground">
        Stock is checked again when you place the order.
      </p>
    </div>
  );
};
