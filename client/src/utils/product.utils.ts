import type { Currency, Product } from '@api/generated/models/index.ts';

import { LOW_STOCK_THRESHOLD } from '@constants/product.constants.ts';
import { CategoryFilter } from '@enums/category-filter.enum.ts';
import { StockState } from '@enums/stock-state.enum.ts';

export const getListPrice = (product: Product, currency: Currency): number | undefined => {
  return currency === 'GBP' ? product.priceList.gbpMinor : product.priceList.eurMinor;
};

export const getStockState = (product: Product): StockState => {
  if (product.inStock > LOW_STOCK_THRESHOLD) return StockState.InStock;
  if (product.inStock > 0) return StockState.LowStock;

  return product.allowSellingWhenOutOfStock ? StockState.Backorder : StockState.OutOfStock;
};

export const canAddUnit = (product: Product, quantityInCart: number): boolean => {
  return product.allowSellingWhenOutOfStock || quantityInCart < product.inStock;
};

export const matchesCategory = (product: Product, filter: CategoryFilter): boolean => {
  if (filter === CategoryFilter.All) return true;
  if (filter === CategoryFilter.Other) return product.category === null;

  return product.category === filter;
};
