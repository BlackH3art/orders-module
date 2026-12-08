import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { PaymentAttemptSchema } from '@app/database';
import type { PaymentResult } from '@app/payments';

import { IsoDateTimeSchema } from '../../schemas/common.schema';
import {
  CurrencyEnum,
  PaymentAttemptOutcomeEnum,
} from '../../schemas/enums.schema';
import {
  OrderResponseSchema,
  toOrderResponse,
} from '../orders/orders.dto.schema';

export const PaymentRequestBodySchema = z
  .object({
    outcome: PaymentAttemptOutcomeEnum.meta({
      description: 'Simulated provider result',
    }),
  })
  .meta({ id: 'PaymentRequest' });
export type PaymentRequestBody = z.infer<typeof PaymentRequestBodySchema>;

export class PaymentRequestBodyDto extends createZodDto(
  PaymentRequestBodySchema,
) {}

export const PaymentAttemptResponseSchema = PaymentAttemptSchema.pick({
  id: true,
  amountMinor: true,
})
  .extend({
    outcome: PaymentAttemptOutcomeEnum,
    currency: CurrencyEnum,
    failureReason: z.string().nullable(),
    createdAt: IsoDateTimeSchema,
  })
  .meta({ id: 'PaymentAttempt' });

export const PaymentResponseSchema = z
  .object({
    attempt: PaymentAttemptResponseSchema,
    order: OrderResponseSchema,
  })
  .meta({ id: 'PaymentResult' });
export type PaymentResponse = z.infer<typeof PaymentResponseSchema>;

export class PaymentResponseDto extends createZodDto(PaymentResponseSchema) {}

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
      createdAt: attempt.createdAt.toISOString(),
    },
    order: toOrderResponse(order, now),
  };
}
