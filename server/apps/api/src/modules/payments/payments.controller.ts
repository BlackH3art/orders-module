import { Body, Controller, HttpStatus, Param, Post, Res } from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiHeader,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';

import { PaymentsService } from '@app/payments';

import {
  PaymentRequestBodyDto,
  PaymentRequestBodySchema,
  PaymentResponseDto,
  toPaymentResponse,
  type PaymentResponse,
} from './payments.dto.schema';

import { ApiErrorResponses } from '../../decorators/api-error-responses.decorator';
import { IdempotencyKey } from '../../decorators/idempotency-key.decorator';
import { ZodValidationPipe } from '../../pipes/zod-validation.pipe';
import { UuidParamSchema } from '../../schemas/common.schema';

@ApiTags('payments')
@Controller('orders/:id')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Post('payments')
  @ApiOperation({
    operationId: 'payOrder',
    summary: 'Simulated payment attempt',
    description:
      'A failed attempt is recorded and the order stays payable until it expires; ' +
      'a successful one confirms the order and triggers the confirmation email.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    description:
      'Client-generated unique value per payment attempt (8–128 chars); reuse it when retrying',
  })
  @ApiCreatedResponse({
    type: PaymentResponseDto,
    description: 'Attempt recorded',
  })
  @ApiOkResponse({
    type: PaymentResponseDto,
    description: 'Idempotency-Key replay: the recorded attempt',
  })
  @ApiErrorResponses(
    HttpStatus.BAD_REQUEST,
    HttpStatus.NOT_FOUND,
    HttpStatus.CONFLICT,
    HttpStatus.UNPROCESSABLE_ENTITY,
  )
  async pay(
    @Param('id', new ZodValidationPipe(UuidParamSchema)) orderId: string,
    @Body(new ZodValidationPipe(PaymentRequestBodySchema))
    body: PaymentRequestBodyDto,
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
