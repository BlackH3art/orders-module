import { Controller, HttpStatus, Param, Post, Res } from '@nestjs/common';
import type { Response } from 'express';

import { RefundsService } from '@app/payments';

import { toRefundResponse, type RefundResponse } from './refunds.dto.schema';

import { ZodValidationPipe } from '../../pipes/zod-validation.pipe';
import { UuidParamSchema } from '../../schemas/common.schema';

@Controller('orders/:id')
export class RefundsController {
  constructor(private readonly refunds: RefundsService) {}

  /**
   * POST /api/orders/:id/refund — requests a full refund of a paid order. 202: accepted,
   * processed in the background; 200: the order already has a refund (repeated request).
   */
  @Post('refund')
  async request(
    @Param('id', new ZodValidationPipe(UuidParamSchema)) orderId: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<RefundResponse> {
    const result = await this.refunds.request(orderId);

    res.status(result.created ? HttpStatus.ACCEPTED : HttpStatus.OK);

    return toRefundResponse(result, new Date());
  }
}
