import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { OrdersService } from '@app/orders';
import type { IdempotencyKeyHeader } from '../common/common.dto.schema';
import { IdempotencyKey } from '../common/idempotency-key.decorator';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import {
  OrderRequestBodySchema,
  toOrderResponse,
  toQuoteResponse,
  type OrderRequestBody,
  type OrderResponse,
  type QuoteResponse,
} from './orders.dto.schema';

@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  /**
   * POST /api/orders/quote — prices a prospective order (lines, discount, VAT, total)
   * with the same rules as placing it, but without side effects. Stock is re-checked
   * when the order is placed.
   */
  @Post('quote')
  @HttpCode(HttpStatus.OK)
  async quote(
    @Body(new ZodValidationPipe(OrderRequestBodySchema)) body: OrderRequestBody,
  ): Promise<QuoteResponse> {
    return toQuoteResponse(await this.orders.quote(body));
  }

  /**
   * POST /api/orders — places an order (reserves stock, payment due within the expiry
   * window). 201 for a new order; 200 when an Idempotency-Key replay returns the
   * existing one.
   */
  @Post()
  async create(
    @Body(new ZodValidationPipe(OrderRequestBodySchema)) body: OrderRequestBody,
    @IdempotencyKey() idempotencyKey: IdempotencyKeyHeader,
    @Res({ passthrough: true }) res: Response,
  ): Promise<OrderResponse> {
    const { order, created } = await this.orders.create(body, idempotencyKey);
    res.status(created ? HttpStatus.CREATED : HttpStatus.OK);
    return toOrderResponse(order, new Date());
  }
}
