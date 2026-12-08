import { Controller, HttpStatus, Param, Post, Res } from '@nestjs/common';
import {
  ApiAcceptedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';

import { RefundsService } from '@app/payments';

import {
  RefundResponseDto,
  toRefundResponse,
  type RefundResponse,
} from './refunds.dto.schema';

import { ApiErrorResponses } from '../../decorators/api-error-responses.decorator';
import { ZodValidationPipe } from '../../pipes/zod-validation.pipe';
import { UuidParamSchema } from '../../schemas/common.schema';

@ApiTags('refunds')
@Controller('orders/:id')
export class RefundsController {
  constructor(private readonly refunds: RefundsService) {}

  @Post('refund')
  @ApiOperation({
    operationId: 'refundOrder',
    summary: 'Request a full refund of a paid order',
    description:
      'Processed in the background; poll the order until paymentStatus is refunded ' +
      '(or the refund status is failed).',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiAcceptedResponse({
    type: RefundResponseDto,
    description: 'Refund accepted for processing',
  })
  @ApiOkResponse({
    type: RefundResponseDto,
    description: 'The order already has a refund (repeated request)',
  })
  @ApiErrorResponses(
    HttpStatus.BAD_REQUEST,
    HttpStatus.NOT_FOUND,
    HttpStatus.CONFLICT,
  )
  async request(
    @Param('id', new ZodValidationPipe(UuidParamSchema)) orderId: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<RefundResponse> {
    const result = await this.refunds.request(orderId);

    res.status(result.created ? HttpStatus.ACCEPTED : HttpStatus.OK);

    return toRefundResponse(result, new Date());
  }
}
