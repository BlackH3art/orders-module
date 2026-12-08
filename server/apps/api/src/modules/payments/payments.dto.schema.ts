import { z } from 'zod';

import {
  PaymentAttemptOutcomeSchema,
  PaymentAttemptSchema,
} from '@app/database';
import type { PaymentResult } from '@app/payments';

import {
  OrderResponseSchema,
  toOrderResponse,
} from '../orders/orders.dto.schema';

export const PaymentRequestBodySchema = z.object({
  /** Simulated provider result. */
  outcome: PaymentAttemptOutcomeSchema,
});
export type PaymentRequestBody = z.infer<typeof PaymentRequestBodySchema>;

export const PaymentAttemptResponseSchema = PaymentAttemptSchema.pick({
  id: true,
  outcome: true,
  amountMinor: true,
  currency: true,
  createdAt: true,
}).extend({
  failureReason: PaymentAttemptSchema.shape.failureReason.unwrap(),
});

export const PaymentResponseSchema = z.object({
  attempt: PaymentAttemptResponseSchema,
  order: OrderResponseSchema,
});
export type PaymentResponse = z.infer<typeof PaymentResponseSchema>;

export function toPaymentResponse(
  { attempt, order }: PaymentResult,
  now: Date,
): PaymentResponse {
  return {
    attempt: {
      id: attempt.id,
      outcome: attempt.outcome,
      amountMinor: attempt.amountMinor,
      currency: attempt.currency,
      failureReason: attempt.failureReason,
      createdAt: attempt.createdAt,
    },
    order: toOrderResponse(order, now),
  };
}
