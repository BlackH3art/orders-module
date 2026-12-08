import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { OrderLineSchema, OrderSchema, RefundSchema } from '@app/database';
import {
  allowedActions,
  orderEvents,
  type OrderDetails,
  type OrderPage,
  type Quote,
} from '@app/orders';

import {
  EmailInputSchema,
  IsoDateTimeSchema,
} from '../../schemas/common.schema';
import {
  CountryEnum,
  CurrencyEnum,
  NotificationStatusEnum,
  OrderStatusEnum,
  PaymentAttemptOutcomeEnum,
  PaymentStatusEnum,
  ProductCategoryEnum,
  RefundStatusEnum,
} from '../../schemas/enums.schema';

// ─── Requests ────────────────────────────────────────────────────────────────

export const OrderItemSchema = z
  .object({
    productId: z.uuid(),
    quantity: OrderLineSchema.shape.quantity.max(99),
  })
  .meta({ id: 'OrderItem' });

/** Body of POST /orders/quote and POST /orders. */
export const OrderRequestBodySchema = z
  .object({
    email: EmailInputSchema.meta({
      description: 'Customer email (trimmed, case-insensitive)',
    }),
    items: z
      .array(OrderItemSchema)
      .min(1)
      .max(50)
      .meta({ description: 'Duplicate productIds are merged' }),
    couponCode: z.string().trim().toUpperCase().min(1).max(64).optional().meta({
      description: 'One of the customer’s coupons (case-insensitive)',
    }),
  })
  .meta({ id: 'OrderRequest' });
export type OrderRequestBody = z.infer<typeof OrderRequestBodySchema>;

export class OrderRequestBodyDto extends createZodDto(OrderRequestBodySchema) {}

export const ListOrdersQuerySchema = z.object({
  email: EmailInputSchema.meta({
    description:
      'Customer email; there is no auth, so this is not access control',
  }),
  status: OrderStatusEnum.optional(),
  paymentStatus: PaymentStatusEnum.optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
export type ListOrdersQuery = z.infer<typeof ListOrdersQuerySchema>;

export class ListOrdersQueryDto extends createZodDto(ListOrdersQuerySchema) {}

// ─── Shared response parts ───────────────────────────────────────────────────

const AppliedCouponSchema = z
  .object({
    code: z.string(),
    discountPercentage: OrderSchema.shape.couponDiscountPercentage
      .unwrap()
      .unwrap(),
    category: ProductCategoryEnum.nullable().meta({
      description: 'Discounted category; null = every line',
    }),
  })
  .meta({ id: 'AppliedCoupon' });

const LINE_AMOUNTS = {
  productId: true,
  productName: true,
  unitPriceMinor: true,
  quantity: true,
  subtotalMinor: true,
  discountMinor: true,
  vatMinor: true,
  totalMinor: true,
} as const;

// ─── Quote ───────────────────────────────────────────────────────────────────

export const QuoteLineResponseSchema = OrderLineSchema.pick(LINE_AMOUNTS)
  .extend({
    productCategory: ProductCategoryEnum.nullable(),
    discounted: z
      .boolean()
      .meta({ description: 'Whether the applied coupon discounts this line' }),
  })
  .meta({ id: 'QuoteLine' });

export const QuoteResponseSchema = OrderSchema.pick({
  vatRateBps: true,
  subtotalMinor: true,
  discountMinor: true,
  vatMinor: true,
  totalMinor: true,
})
  .extend({
    currency: CurrencyEnum,
    deliveryCountry: CountryEnum,
    coupon: AppliedCouponSchema.nullable(),
    lines: z.array(QuoteLineResponseSchema),
    netMinor: z.number().int().nonnegative().meta({
      description: 'Subtotal minus discount: the amount VAT is charged on',
    }),
  })
  .meta({ id: 'Quote' });
export type QuoteResponse = z.infer<typeof QuoteResponseSchema>;

export class QuoteResponseDto extends createZodDto(QuoteResponseSchema) {}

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

// ─── Order ───────────────────────────────────────────────────────────────────

export const OrderActionSchema = z
  .enum(['pay', 'refund'])
  .meta({ id: 'OrderAction' });

export const OrderEventResponseSchema = z
  .object({
    type: z
      .enum([
        'order_placed',
        'payment_failed',
        'payment_succeeded',
        'order_expired',
        'email_sent',
        'email_failed',
        'refund_requested',
        'refund_completed',
        'refund_failed',
      ])
      .meta({ id: 'OrderEventType' }),
    at: IsoDateTimeSchema,
    message: z.string(),
  })
  .meta({ id: 'OrderEvent' });

export const OrderLineResponseSchema = OrderLineSchema.pick(LINE_AMOUNTS)
  .extend({ productCategory: ProductCategoryEnum.nullable() })
  .meta({ id: 'OrderLine' });

export const PaymentAttemptSummarySchema = z
  .object({
    outcome: PaymentAttemptOutcomeEnum,
    failureReason: z.string().nullable(),
    createdAt: IsoDateTimeSchema,
  })
  .meta({ id: 'PaymentAttemptSummary' });

export const RefundSummarySchema = RefundSchema.pick({ amountMinor: true })
  .extend({
    status: RefundStatusEnum,
    requestedAt: IsoDateTimeSchema,
    processedAt: IsoDateTimeSchema.nullable(),
  })
  .meta({ id: 'RefundSummary' });

/** Full order as shown on its detail page (also returned by POST /orders). */
export const OrderResponseSchema = OrderSchema.pick({
  id: true,
  number: true,
  vatRateBps: true,
  subtotalMinor: true,
  discountMinor: true,
  vatMinor: true,
  totalMinor: true,
})
  .extend({
    reference: z
      .string()
      .meta({ description: 'Display reference, e.g. ORD-1001' }),
    status: OrderStatusEnum,
    paymentStatus: PaymentStatusEnum,
    currency: CurrencyEnum,
    deliveryCountry: CountryEnum,
    netMinor: z.number().int().nonnegative(),
    createdAt: IsoDateTimeSchema,
    expiresAt: IsoDateTimeSchema.meta({
      description: 'Payment deadline; the order expires if unpaid by then',
    }),
    paidAt: IsoDateTimeSchema.nullable(),
    expiredAt: IsoDateTimeSchema.nullable(),
    refundedAt: IsoDateTimeSchema.nullable(),
    coupon: AppliedCouponSchema.nullable(),
    lines: z.array(OrderLineResponseSchema),
    customer: z
      .object({ name: z.string(), email: OrderSchema.shape.customerEmail })
      .meta({ id: 'OrderCustomer' }),
    allowedActions: z.array(OrderActionSchema).meta({
      description:
        'What the customer can do now; render actions from this, not from statuses',
    }),
    lastPaymentAttempt: PaymentAttemptSummarySchema.nullable().meta({
      description:
        'Most recent attempt; a failed attempt keeps the order payable',
    }),
    emailStatus: NotificationStatusEnum.nullable().meta({
      description: 'Confirmation email delivery state, once the order is paid',
    }),
    refund: RefundSummarySchema.nullable(),
    events: z
      .array(OrderEventResponseSchema)
      .meta({ description: 'Activity timeline, newest first' }),
  })
  .meta({ id: 'Order' });
export type OrderResponse = z.infer<typeof OrderResponseSchema>;

export class OrderResponseDto extends createZodDto(OrderResponseSchema) {}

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
    createdAt: order.createdAt.toISOString(),
    expiresAt: order.expiresAt.toISOString(),
    paidAt: order.paidAt?.toISOString() ?? null,
    expiredAt: order.expiredAt?.toISOString() ?? null,
    refundedAt: order.refundedAt?.toISOString() ?? null,
    customer: { name: order.customer.name, email: order.customerEmail },
    allowedActions: allowedActions(order, now),
    lastPaymentAttempt: lastAttempt
      ? {
          outcome: lastAttempt.outcome,
          failureReason: lastAttempt.failureReason,
          createdAt: lastAttempt.createdAt.toISOString(),
        }
      : null,
    emailStatus: notification?.status ?? null,
    refund: order.refund
      ? {
          status: order.refund.status,
          amountMinor: order.refund.amountMinor,
          requestedAt: order.refund.requestedAt.toISOString(),
          processedAt: order.refund.processedAt?.toISOString() ?? null,
        }
      : null,
    events: orderEvents(order).map((event) => ({
      type: event.type,
      at: event.at.toISOString(),
      message: event.message,
    })),
  };
}

// ─── Orders list ─────────────────────────────────────────────────────────────

export const OrderSummaryResponseSchema = OrderSchema.pick({
  id: true,
  number: true,
  totalMinor: true,
  customerEmail: true,
})
  .extend({
    reference: z.string(),
    status: OrderStatusEnum,
    paymentStatus: PaymentStatusEnum,
    currency: CurrencyEnum,
    createdAt: IsoDateTimeSchema,
    expiresAt: IsoDateTimeSchema,
    itemCount: z
      .number()
      .int()
      .positive()
      .meta({ description: 'Total quantity across lines' }),
    lastPaymentOutcome: PaymentAttemptOutcomeEnum.nullable(),
  })
  .meta({ id: 'OrderSummary' });

export const OrderListResponseSchema = z
  .object({
    items: z.array(OrderSummaryResponseSchema),
    page: z.number().int(),
    pageSize: z.number().int(),
    total: z.number().int(),
  })
  .meta({ id: 'OrderList' });
export type OrderListResponse = z.infer<typeof OrderListResponseSchema>;

export class OrderListResponseDto extends createZodDto(
  OrderListResponseSchema,
) {}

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
      createdAt: order.createdAt.toISOString(),
      expiresAt: order.expiresAt.toISOString(),
      itemCount: order.lines.reduce((sum, line) => sum + line.quantity, 0),
      lastPaymentOutcome: order.paymentAttempts[0]?.outcome ?? null,
    })),
    page: query.page,
    pageSize: query.pageSize,
    total,
  };
}
