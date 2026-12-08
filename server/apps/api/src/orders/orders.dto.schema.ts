import { z } from 'zod';
import { OrderLineSchema, OrderSchema } from '@app/database';
import type { Quote } from '@app/orders';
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
