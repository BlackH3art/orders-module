import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { OrdersService } from '@app/orders';
import {
  UuidParamSchema,
  type IdempotencyKeyHeader,
} from '../../schemas/common.schema';
import { IdempotencyKey } from '../../decorators/idempotency-key.decorator';
import { ZodValidationPipe } from '../../pipes/zod-validation.pipe';
import {
  ListOrdersQuerySchema,
  OrderRequestBodySchema,
  toOrderListResponse,
  toOrderResponse,
  toQuoteResponse,
  type ListOrdersQuery,
  type OrderListResponse,
  type OrderRequestBody,
  type OrderResponse,
  type QuoteResponse,
} from './orders.dto.schema';

@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  /**
   * GET /api/orders?email=&status=&paymentStatus=&page=&pageSize= — a customer's orders,
   * newest first. Filtering by email is not access control (there is no auth).
   */
  @Get()
  async list(
    @Query(new ZodValidationPipe(ListOrdersQuerySchema)) query: ListOrdersQuery,
  ): Promise<OrderListResponse> {
    return toOrderListResponse(await this.orders.list(query), query);
  }

  /**
   * GET /api/orders/:id — full order details: lines, totals, statuses, allowed actions,
   * payment/email/refund state and activity. Clients poll it while the order is pending,
   * so a background expiry shows up without any customer action.
   */
  @Get(':id')
  async get(
    @Param('id', new ZodValidationPipe(UuidParamSchema)) id: string,
  ): Promise<OrderResponse> {
    return toOrderResponse(await this.orders.getById(id), new Date());
  }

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
