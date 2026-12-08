import { z } from 'zod';

import { RefundSchema } from '@app/database';
import type { RefundResult } from '@app/payments';

import {
  OrderResponseSchema,
  toOrderResponse,
} from '../orders/orders.dto.schema';

export const RefundResponseSchema = z.object({
  refund: RefundSchema.pick({
    id: true,
    status: true,
    amountMinor: true,
    currency: true,
    requestedAt: true,
  }).extend({
    processedAt: RefundSchema.shape.processedAt.unwrap(),
  }),
  order: OrderResponseSchema,
});
export type RefundResponse = z.infer<typeof RefundResponseSchema>;

export function toRefundResponse(
  { refund, order }: RefundResult,
  now: Date,
): RefundResponse {
  return {
    refund: {
      id: refund.id,
      status: refund.status,
      amountMinor: refund.amountMinor,
      currency: refund.currency,
      requestedAt: refund.requestedAt,
      processedAt: refund.processedAt,
    },
    order: toOrderResponse(order, now),
  };
}
