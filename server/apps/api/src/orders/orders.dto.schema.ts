import { z } from 'zod';
import {
  NotificationSchema,
  OrderLineSchema,
  OrderSchema,
  OrderStatusSchema,
  PaymentAttemptSchema,
  PaymentStatusSchema,
  RefundSchema,
} from '@app/database';
import {
  allowedActions,
  orderEvents,
  type OrderDetails,
  type OrderPage,
  type Quote,
} from '@app/orders';
import { EmailInputSchema } from '../common/common.dto.schema';

// ─── Requests ────────────────────────────────────────────────────────────────

export const OrderItemSchema = z.object({
  productId: z.uuid(),
  /** Generated rule (int ≥ 1) plus a sane per-line cap. */
  quantity: OrderLineSchema.shape.quantity.max(99),
});

/** Body of POST /orders/quote and POST /orders. */
export const OrderRequestBodySchema = z.object({
  email: EmailInputSchema,
  items: z.array(OrderItemSchema).min(1).max(50),
  couponCode: z.string().trim().toUpperCase().min(1).max(64).optional(),
});
export type OrderRequestBody = z.infer<typeof OrderRequestBodySchema>;

// ─── Responses ───────────────────────────────────────────────────────────────

const AppliedCouponSchema = z.object({
  code: z.string(),
  discountPercentage: OrderSchema.shape.couponDiscountPercentage
    .unwrap()
    .unwrap(),
  category: OrderSchema.shape.couponCategory.unwrap(),
});

export const QuoteLineResponseSchema = OrderLineSchema.pick({
  productId: true,
  productName: true,
  unitPriceMinor: true,
  quantity: true,
  subtotalMinor: true,
  discountMinor: true,
  vatMinor: true,
  totalMinor: true,
}).extend({
  productCategory: OrderLineSchema.shape.productCategory.unwrap(),
  discounted: z.boolean(),
});

export const QuoteResponseSchema = OrderSchema.pick({
  currency: true,
  deliveryCountry: true,
  vatRateBps: true,
  subtotalMinor: true,
  discountMinor: true,
  vatMinor: true,
  totalMinor: true,
}).extend({
  coupon: AppliedCouponSchema.nullable(),
  lines: z.array(QuoteLineResponseSchema),
  netMinor: z.number().int().nonnegative(),
});
export type QuoteResponse = z.infer<typeof QuoteResponseSchema>;

export function toQuoteResponse(quote: Quote): QuoteResponse {
  return {
    currency: quote.currency,
    deliveryCountry: quote.deliveryCountry,
    vatRateBps: quote.vatRateBps,
    coupon: quote.coupon,
    lines: quote.lines,
    subtotalMinor: quote.subtotalMinor,
    discountMinor: quote.discountMinor,
    netMinor: quote.netMinor,
    vatMinor: quote.vatMinor,
    totalMinor: quote.totalMinor,
  };
}

export const OrderActionSchema = z.enum(['pay', 'refund']);

export const OrderEventResponseSchema = z.object({
  type: z.enum([
    'order_placed',
    'payment_failed',
    'payment_succeeded',
    'order_expired',
    'email_sent',
    'email_failed',
    'refund_requested',
    'refund_completed',
    'refund_failed',
  ]),
  at: z.date(),
  message: z.string(),
});

export const OrderLineResponseSchema = OrderLineSchema.pick({
  productId: true,
  productName: true,
  unitPriceMinor: true,
  quantity: true,
  subtotalMinor: true,
  discountMinor: true,
  vatMinor: true,
  totalMinor: true,
}).extend({
  productCategory: OrderLineSchema.shape.productCategory.unwrap(),
});

/** Full order as shown on its detail page (also returned by POST /orders). */
export const OrderResponseSchema = OrderSchema.pick({
  id: true,
  number: true,
  status: true,
  paymentStatus: true,
  currency: true,
  deliveryCountry: true,
  vatRateBps: true,
  subtotalMinor: true,
  discountMinor: true,
  vatMinor: true,
  totalMinor: true,
  createdAt: true,
  expiresAt: true,
}).extend({
  /** Display reference, e.g. ORD-1001. */
  reference: z.string(),
  netMinor: z.number().int().nonnegative(),
  paidAt: OrderSchema.shape.paidAt.unwrap(),
  expiredAt: OrderSchema.shape.expiredAt.unwrap(),
  refundedAt: OrderSchema.shape.refundedAt.unwrap(),
  coupon: AppliedCouponSchema.nullable(),
  lines: z.array(OrderLineResponseSchema),
  customer: z.object({
    name: z.string(),
    email: OrderSchema.shape.customerEmail,
  }),
  /** What the customer can do now; clients render actions from this, not from statuses. */
  allowedActions: z.array(OrderActionSchema),
  /** Outcome of the most recent payment attempt (a failed attempt keeps the order payable). */
  lastPaymentAttempt: PaymentAttemptSchema.pick({
    outcome: true,
    createdAt: true,
  })
    .extend({
      failureReason: PaymentAttemptSchema.shape.failureReason.unwrap(),
    })
    .nullable(),
  /** Confirmation email delivery state, once the order is paid. */
  emailStatus: NotificationSchema.shape.status.nullable(),
  refund: RefundSchema.pick({
    status: true,
    amountMinor: true,
    requestedAt: true,
  })
    .extend({ processedAt: RefundSchema.shape.processedAt.unwrap() })
    .nullable(),
  events: z.array(OrderEventResponseSchema),
});
export type OrderResponse = z.infer<typeof OrderResponseSchema>;

export function formatOrderReference(number: number): string {
  return `ORD-${number}`;
}

export function toOrderResponse(order: OrderDetails, now: Date): OrderResponse {
  const coupon =
    order.couponCode && order.couponDiscountPercentage !== null
      ? {
          code: order.couponCode,
          discountPercentage: order.couponDiscountPercentage,
          category: order.couponCategory,
        }
      : null;
  const lastAttempt = order.paymentAttempts.at(-1);
  const notification = order.notifications[0];

  return {
    id: order.id,
    number: order.number,
    reference: formatOrderReference(order.number),
    status: order.status,
    paymentStatus: order.paymentStatus,
    currency: order.currency,
    deliveryCountry: order.deliveryCountry,
    vatRateBps: order.vatRateBps,
    coupon,
    lines: order.lines.map((line) => ({
      productId: line.productId,
      productName: line.productName,
      productCategory: line.productCategory,
      unitPriceMinor: line.unitPriceMinor,
      quantity: line.quantity,
      subtotalMinor: line.subtotalMinor,
      discountMinor: line.discountMinor,
      vatMinor: line.vatMinor,
      totalMinor: line.totalMinor,
    })),
    subtotalMinor: order.subtotalMinor,
    discountMinor: order.discountMinor,
    netMinor: order.subtotalMinor - order.discountMinor,
    vatMinor: order.vatMinor,
    totalMinor: order.totalMinor,
    createdAt: order.createdAt,
    expiresAt: order.expiresAt,
    paidAt: order.paidAt,
    expiredAt: order.expiredAt,
    refundedAt: order.refundedAt,
    customer: { name: order.customer.name, email: order.customerEmail },
    allowedActions: allowedActions(order, now),
    lastPaymentAttempt: lastAttempt
      ? {
          outcome: lastAttempt.outcome,
          failureReason: lastAttempt.failureReason,
          createdAt: lastAttempt.createdAt,
        }
      : null,
    emailStatus: notification?.status ?? null,
    refund: order.refund
      ? {
          status: order.refund.status,
          amountMinor: order.refund.amountMinor,
          requestedAt: order.refund.requestedAt,
          processedAt: order.refund.processedAt,
        }
      : null,
    events: orderEvents(order),
  };
}

// ─── Orders list ─────────────────────────────────────────────────────────────

export const ListOrdersQuerySchema = z.object({
  email: EmailInputSchema,
  status: OrderStatusSchema.optional(),
  paymentStatus: PaymentStatusSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
export type ListOrdersQuery = z.infer<typeof ListOrdersQuerySchema>;

export const OrderSummaryResponseSchema = OrderSchema.pick({
  id: true,
  number: true,
  status: true,
  paymentStatus: true,
  currency: true,
  totalMinor: true,
  customerEmail: true,
  createdAt: true,
  expiresAt: true,
}).extend({
  reference: z.string(),
  /** Total quantity across lines. */
  itemCount: z.number().int().positive(),
  lastPaymentOutcome: PaymentAttemptSchema.shape.outcome.nullable(),
});

export const OrderListResponseSchema = z.object({
  items: z.array(OrderSummaryResponseSchema),
  page: z.number().int(),
  pageSize: z.number().int(),
  total: z.number().int(),
});
export type OrderListResponse = z.infer<typeof OrderListResponseSchema>;

export function toOrderListResponse(
  { items, total }: OrderPage,
  query: ListOrdersQuery,
): OrderListResponse {
  return {
    items: items.map((order) => ({
      id: order.id,
      number: order.number,
      reference: formatOrderReference(order.number),
      status: order.status,
      paymentStatus: order.paymentStatus,
      currency: order.currency,
      totalMinor: order.totalMinor,
      customerEmail: order.customerEmail,
      createdAt: order.createdAt,
      expiresAt: order.expiresAt,
      itemCount: order.lines.reduce((sum, line) => sum + line.quantity, 0),
      lastPaymentOutcome: order.paymentAttempts[0]?.outcome ?? null,
    })),
    page: query.page,
    pageSize: query.pageSize,
    total,
  };
}
