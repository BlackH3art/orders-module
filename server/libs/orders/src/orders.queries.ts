import type { Prisma } from '@app/database';

/** Relations loaded for an order's detail view (read-only joins across modules). */
export const orderDetailsInclude = {
  customer: { select: { name: true } },
  lines: { orderBy: { productName: 'asc' } },
  paymentAttempts: { orderBy: { createdAt: 'asc' } },
  refund: true,
  notifications: { where: { type: 'order_confirmation' } },
} as const satisfies Prisma.OrderInclude;
