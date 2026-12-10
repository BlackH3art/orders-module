import type { FC } from 'react';

import type { Currency, Product } from '@api/generated/models/index.ts';
import { Badge } from '@shadcn/badge.tsx';
import { Button } from '@shadcn/button.tsx';
import { Card, CardContent, CardFooter } from '@shadcn/card.tsx';

import { CATEGORY_LABELS, UNCATEGORISED_LABEL } from '@constants/labels.constants.ts';
import { StockState } from '@enums/stock-state.enum.ts';
import { formatMoney } from '@utils/money.utils.ts';
import { canAddUnit, getListPrice, getStockState } from '@utils/product.utils.ts';

import { StockBadge } from './StockBadge.tsx';

interface ProductCardProps {
  product: Product;
  /** The customer's currency; undefined until they're identified. */
  currency: Currency | undefined;
  quantityInCart: number;
  onAdd: (productId: string) => void;
}

export const ProductCard: FC<ProductCardProps> = ({
  product,
  currency,
  quantityInCart,
  onAdd,
}) => {
  const price = currency ? getListPrice(product, currency) : undefined;
  const notSold = currency !== undefined && price === undefined;
  const unavailable = getStockState(product) === StockState.OutOfStock;
  const atStockLimit = !unavailable && !canAddUnit(product, quantityInCart);

  const action = notSold
    ? `Not sold in ${currency}`
    : unavailable
      ? 'Unavailable'
      : atStockLimit
        ? 'No more in stock'
        : quantityInCart > 0
          ? `Add another (${quantityInCart} in cart)`
          : 'Add to cart';

  return (
    <Card className="justify-between">
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-1.5">
          <Badge variant="secondary">
            {product.category ? CATEGORY_LABELS[product.category] : UNCATEGORISED_LABEL}
          </Badge>
          <StockBadge product={product} />
        </div>

        <div className="flex flex-col gap-1">
          <h3 className="font-medium">{product.name}</h3>
          <p className="text-sm text-muted-foreground">{product.shortDescription}</p>
        </div>

        <p className="text-sm">
          {currency === undefined ? (
            <span className="text-muted-foreground">Enter your email to see prices</span>
          ) : price === undefined ? (
            '—'
          ) : (
            <>
              <span className="text-base font-semibold">{formatMoney(price, currency)}</span>{' '}
              <span className="text-muted-foreground">excl. VAT</span>
            </>
          )}
        </p>
      </CardContent>

      <CardFooter>
        <Button
          className="w-full"
          disabled={notSold || unavailable || atStockLimit}
          onClick={() => onAdd(product.id)}
        >
          {action}
        </Button>
      </CardFooter>
    </Card>
  );
};
