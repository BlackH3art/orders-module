import { Body, Controller, HttpStatus, Param, Post, Res } from '@nestjs/common';
import type { Response } from 'express';

import { PaymentsService } from '@app/payments';

import {
  PaymentRequestBodySchema,
  toPaymentResponse,
  type PaymentRequestBody,
  type PaymentResponse,
} from './payments.dto.schema';

import { IdempotencyKey } from '../../decorators/idempotency-key.decorator';
import { ZodValidationPipe } from '../../pipes/zod-validation.pipe';
import { UuidParamSchema } from '../../schemas/common.schema';

@Controller('orders/:id')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  /**
   * POST /api/orders/:id/payments — simulated payment, `{ outcome: 'succeeded' | 'failed' }`.
   * A failed attempt is recorded and the order stays payable until it expires. Requires an
   * Idempotency-Key: 201 for a new attempt, 200 when a retry returns the recorded one.
   */
  @Post('payments')
  async pay(
    @Param('id', new ZodValidationPipe(UuidParamSchema)) orderId: string,
    @Body(new ZodValidationPipe(PaymentRequestBodySchema))
    body: PaymentRequestBody,
    @IdempotencyKey({ required: true }) idempotencyKey: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<PaymentResponse> {
    const result = await this.payments.pay({
      orderId,
      outcome: body.outcome,
      idempotencyKey,
    });

    res.status(result.created ? HttpStatus.CREATED : HttpStatus.OK);

    return toPaymentResponse(result, new Date());
  }
}
