import type { FC } from 'react';

import type { Product } from '@api/generated/models/index.ts';
import { Badge } from '@shadcn/badge.tsx';

import { StockState } from '@enums/stock-state.enum.ts';
import { cn } from '@lib/utils.ts';
import { getStockState } from '@utils/product.utils.ts';

const STYLES: Record<StockState, string> = {
  [StockState.InStock]: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  [StockState.LowStock]: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  [StockState.Backorder]: 'border-sky-500/30 bg-sky-500/10 text-sky-300',
  [StockState.OutOfStock]: 'border-border bg-muted text-muted-foreground',
};

interface StockBadgeProps {
  product: Product;
}

export const StockBadge: FC<StockBadgeProps> = ({ product }) => {
  const state = getStockState(product);
  const label = {
    [StockState.InStock]: 'In stock',
    [StockState.LowStock]: `Only ${product.inStock} left`,
    [StockState.Backorder]: 'Backorder',
    [StockState.OutOfStock]: 'Out of stock',
  }[state];

  return (
    <Badge variant="outline" className={cn(STYLES[state])}>
      {label}
    </Badge>
  );
};
