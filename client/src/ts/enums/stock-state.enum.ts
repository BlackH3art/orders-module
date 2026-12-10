export const StockState = {
  InStock: 'in_stock',
  LowStock: 'low_stock',
  Backorder: 'backorder',
  OutOfStock: 'out_of_stock',
} as const;
export type StockState = (typeof StockState)[keyof typeof StockState];
