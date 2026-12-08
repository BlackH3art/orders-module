import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { OrdersService } from '@app/orders';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import {
  OrderRequestBodySchema,
  toQuoteResponse,
  type OrderRequestBody,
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
}
