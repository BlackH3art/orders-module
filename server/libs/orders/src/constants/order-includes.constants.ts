import type { Prisma } from '@app/database';

/** Relations loaded for an order's detail view (read-only joins across modules). */
export const orderDetailsInclude = {
  customer: { select: { name: true } },
  lines: { orderBy: { productName: 'asc' } },
  paymentAttempts: { orderBy: { createdAt: 'asc' } },
  refund: true,
  notifications: { where: { type: 'order_confirmation' } },
} as const satisfies Prisma.OrderInclude;

/** Relations loaded for a row of the orders list. */
export const orderSummaryInclude = {
  lines: { select: { quantity: true } },
  paymentAttempts: {
    select: { outcome: true },
    orderBy: { createdAt: 'desc' },
    take: 1,
  },
} as const satisfies Prisma.OrderInclude;
