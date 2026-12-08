import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { RefundSchema } from '@app/database';
import type { RefundResult } from '@app/payments';

import { IsoDateTimeSchema } from '../../schemas/common.schema';
import { CurrencyEnum, RefundStatusEnum } from '../../schemas/enums.schema';
import {
  OrderResponseSchema,
  toOrderResponse,
} from '../orders/orders.dto.schema';

export const RefundResponseSchema = z
  .object({
    refund: RefundSchema.pick({ id: true, amountMinor: true })
      .extend({
        status: RefundStatusEnum,
        currency: CurrencyEnum,
        failureReason: z.string().nullable(),
        requestedAt: IsoDateTimeSchema,
        processedAt: IsoDateTimeSchema.nullable(),
      })
      .meta({ id: 'Refund' }),
    order: OrderResponseSchema,
  })
  .meta({ id: 'RefundResult' });
export type RefundResponse = z.infer<typeof RefundResponseSchema>;

export class RefundResponseDto extends createZodDto(RefundResponseSchema) {}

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
      failureReason: refund.failureReason,
      requestedAt: refund.requestedAt.toISOString(),
      processedAt: refund.processedAt?.toISOString() ?? null,
    },
    order: toOrderResponse(order, now),
  };
}
