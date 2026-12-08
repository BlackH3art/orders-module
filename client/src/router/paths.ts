/** Route paths; build links to parameterised ones with `generatePath`. */
export const Paths = {
  Products: '/',
  Checkout: '/checkout',
  Orders: '/orders',
  OrderDetails: '/orders/:id',
} as const;
