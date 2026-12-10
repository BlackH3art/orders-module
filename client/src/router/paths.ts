/** Route paths; build links to parameterised ones with `generatePath`. */
export const Paths = {
  Home: '/',
  Products: '/products',
  Checkout: '/checkout',
  Orders: '/orders',
  OrderDetails: '/orders/:id',
} as const;
