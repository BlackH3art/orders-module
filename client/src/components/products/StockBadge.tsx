import type { FC } from 'react';

import type { Product } from '@api/generated/models/index.ts';
import { Badge } from '@shadcn/badge.tsx';

import { BADGE_TONES } from '@constants/badge.constants.ts';
import { StockState } from '@enums/stock-state.enum.ts';
import { getStockState } from '@utils/product.utils.ts';


interface StockBadgeProps {
  product: Product;
}

export const StockBadge: FC<StockBadgeProps> = ({ product }) => {
  const TONES: Record<StockState, string> = {
    [StockState.InStock]: BADGE_TONES.success,
    [StockState.LowStock]: BADGE_TONES.warning,
    [StockState.Backorder]: BADGE_TONES.info,
    [StockState.OutOfStock]: BADGE_TONES.neutral,
  };

  const state = getStockState(product);

  const label = {
    [StockState.InStock]: 'In stock',
    [StockState.LowStock]: `Only ${product.inStock} left`,
    [StockState.Backorder]: 'Backorder',
    [StockState.OutOfStock]: 'Out of stock',
  }[state];

  return (
    <Badge variant="outline" className={TONES[state]}>
      {label}
    </Badge>
  );
};
