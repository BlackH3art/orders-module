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
import {
  ApiCreatedResponse,
  ApiHeader,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';

import { OrdersService } from '@app/orders';

import {
  ListOrdersQueryDto,
  ListOrdersQuerySchema,
  OrderListResponseDto,
  OrderRequestBodyDto,
  OrderRequestBodySchema,
  OrderResponseDto,
  QuoteResponseDto,
  toOrderListResponse,
  toOrderResponse,
  toQuoteResponse,
  type OrderListResponse,
  type OrderResponse,
  type QuoteResponse,
} from './orders.dto.schema';

import { ApiErrorResponses } from '../../decorators/api-error-responses.decorator';
import { IdempotencyKey } from '../../decorators/idempotency-key.decorator';
import { ZodValidationPipe } from '../../pipes/zod-validation.pipe';
import {
  UuidParamSchema,
  type IdempotencyKeyHeader,
} from '../../schemas/common.schema';

@ApiTags('orders')
@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get()
  @ApiOperation({
    operationId: 'listOrders',
    summary: "A customer's orders, newest first",
    description:
      'Filtered by email; there is no auth, so this is not access control.',
  })
  @ApiOkResponse({ type: OrderListResponseDto })
  @ApiErrorResponses(HttpStatus.BAD_REQUEST)
  async list(
    @Query(new ZodValidationPipe(ListOrdersQuerySchema))
    query: ListOrdersQueryDto,
  ): Promise<OrderListResponse> {
    return toOrderListResponse(await this.orders.list(query), query);
  }

  @Get(':id')
  @ApiOperation({
    operationId: 'getOrder',
    summary: 'Full order details',
    description:
      'Lines, totals, statuses, allowed actions, payment/email/refund state and activity. ' +
      'Poll it while the order is pending: expiry happens in the background.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: OrderResponseDto })
  @ApiErrorResponses(HttpStatus.BAD_REQUEST, HttpStatus.NOT_FOUND)
  async get(
    @Param('id', new ZodValidationPipe(UuidParamSchema)) id: string,
  ): Promise<OrderResponse> {
    return toOrderResponse(await this.orders.getById(id), new Date());
  }

  @Post('quote')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'quoteOrder',
    summary: 'Price a prospective order without side effects',
    description:
      'Same rules as placing it (VAT, coupon, currency, stock); stock is re-checked on creation.',
  })
  @ApiOkResponse({ type: QuoteResponseDto })
  @ApiErrorResponses(
    HttpStatus.BAD_REQUEST,
    HttpStatus.NOT_FOUND,
    HttpStatus.UNPROCESSABLE_ENTITY,
  )
  async quote(
    @Body(new ZodValidationPipe(OrderRequestBodySchema))
    body: OrderRequestBodyDto,
  ): Promise<QuoteResponse> {
    return toQuoteResponse(await this.orders.quote(body));
  }

  @Post()
  @ApiOperation({
    operationId: 'createOrder',
    summary: 'Place an order',
    description:
      'Reserves stock; payment is due before expiresAt. With an Idempotency-Key, a retry returns the existing order.',
  })
  @ApiHeader({
    name: 'Idempotency-Key',
    required: false,
    description:
      'Client-generated unique value per order attempt (8–128 chars)',
  })
  @ApiCreatedResponse({ type: OrderResponseDto, description: 'Order placed' })
  @ApiOkResponse({
    type: OrderResponseDto,
    description: 'Idempotency-Key replay: the existing order',
  })
  @ApiErrorResponses(
    HttpStatus.BAD_REQUEST,
    HttpStatus.NOT_FOUND,
    HttpStatus.UNPROCESSABLE_ENTITY,
  )
  async create(
    @Body(new ZodValidationPipe(OrderRequestBodySchema))
    body: OrderRequestBodyDto,
    @IdempotencyKey() idempotencyKey: IdempotencyKeyHeader,
    @Res({ passthrough: true }) res: Response,
  ): Promise<OrderResponse> {
    const { order, created } = await this.orders.create(body, idempotencyKey);

    res.status(created ? HttpStatus.CREATED : HttpStatus.OK);

    return toOrderResponse(order, new Date());
  }
}
