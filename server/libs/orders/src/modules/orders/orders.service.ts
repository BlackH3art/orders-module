import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { DomainError, ErrorCode } from '@app/common';
import type { EnvironmentVariables } from '@app/config';
import { isUniqueViolation, Prisma, PrismaService } from '@app/database';

import type {
  CreateOrderResult,
  ListOrdersFilter,
  OrderDetails,
  OrderPage,
  OrderRequest,
  Quote,
} from './orders.types';

import {
  orderDetailsInclude,
  orderSummaryInclude,
} from '../../constants/order-includes.constants';
import { normalizeEmail } from '../../utils/email.utils';
import {
  assertPayable,
  assertRefundable,
} from '../../utils/order-transitions.utils';
import { calculateQuote, mergeItems } from '../../utils/pricing.utils';
import { CustomersService } from '../customers/customers.service';

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly customers: CustomersService,
    private readonly config: ConfigService<EnvironmentVariables, true>,
  ) {}

  async quote(request: OrderRequest): Promise<Quote> {
    const customer = await this.customers.getByEmail(request.email);

    const productIds = mergeItems(request.items).map((i) => i.productId);

    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds } },
    });

    return calculateQuote({
      customer,
      products,
      items: request.items,
      couponCode: request.couponCode,
    });
  }

  /**
   * Places an order: prices it, reserves stock and stores snapshot lines in one
   * transaction. Payment is due within PAYMENT_EXPIRY_MINUTES of creation.
   *
   * Stock is reserved with a guarded atomic decrement, so concurrent orders (across
   * instances) can never oversell; rows are locked in product-id order to avoid deadlocks.
   * With an idempotency key, a retried request returns the order the first one created.
   */
  async create(
    request: OrderRequest,
    idempotencyKey?: string,
  ): Promise<CreateOrderResult> {
    if (idempotencyKey) {
      const existing = await this.findByIdempotencyKey(idempotencyKey, request);

      if (existing) return { order: existing, created: false };
    }

    const customer = await this.customers.getByEmail(request.email);

    const items = mergeItems(request.items).sort((a, b) =>
      a.productId.localeCompare(b.productId),
    );
    const expiryMinutes = this.config.get('PAYMENT_EXPIRY_MINUTES', {
      infer: true,
    });

    try {
      const order = await this.prisma.$transaction(async (tx) => {
        const products = await tx.product.findMany({
          where: { id: { in: items.map((i) => i.productId) } },
        });

        const quote = calculateQuote({
          customer,
          products,
          items,
          couponCode: request.couponCode,
        });

        for (const { productId, quantity } of items) {
          const { count } = await tx.product.updateMany({
            where: {
              id: productId,
              OR: [
                { inStock: { gte: quantity } },
                { allowSellingWhenOutOfStock: true },
              ],
            },
            data: { inStock: { decrement: quantity } },
          });

          if (count === 0) {
            throw new DomainError(
              ErrorCode.InsufficientStock,
              'Not enough stock left for this order',
              { productId, requested: quantity },
            );
          }
        }

        const createdAt = new Date();
        const expiresAt = new Date(
          createdAt.getTime() + expiryMinutes * 60_000,
        );

        return tx.order.create({
          data: {
            customerId: customer.id,
            customerEmail: customer.email,
            deliveryCountry: quote.deliveryCountry,
            currency: quote.currency,
            vatRateBps: quote.vatRateBps,
            couponCode: quote.coupon?.code,
            couponDiscountPercentage: quote.coupon?.discountPercentage,
            couponCategory: quote.coupon?.category,
            subtotalMinor: quote.subtotalMinor,
            discountMinor: quote.discountMinor,
            vatMinor: quote.vatMinor,
            totalMinor: quote.totalMinor,
            idempotencyKey,
            createdAt,
            expiresAt,
            lines: {
              create: quote.lines.map((line) => ({
                productId: line.productId,
                productName: line.productName,
                productCategory: line.productCategory,
                unitPriceMinor: line.unitPriceMinor,
                quantity: line.quantity,
                subtotalMinor: line.subtotalMinor,
                discountMinor: line.discountMinor,
                vatMinor: line.vatMinor,
                totalMinor: line.totalMinor,
              })),
            },
          },
          include: orderDetailsInclude,
        });
      });

      return { order, created: true };
    } catch (error) {
      if (idempotencyKey && isUniqueViolation(error)) {
        const existing = await this.findByIdempotencyKey(
          idempotencyKey,
          request,
        );

        if (existing) return { order: existing, created: false };
      }

      throw error;
    }
  }

  async getById(id: string): Promise<OrderDetails> {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: orderDetailsInclude,
    });

    if (!order) {
      throw new DomainError(ErrorCode.OrderNotFound, 'Order not found', { id });
    }

    return order;
  }

  async list(filter: ListOrdersFilter): Promise<OrderPage> {
    const where: Prisma.OrderWhereInput = {
      customer: { email: normalizeEmail(filter.email) },
      status: filter.status,
      paymentStatus: filter.paymentStatus,
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.order.findMany({
        where,
        include: orderSummaryInclude,
        orderBy: { createdAt: 'desc' },
        skip: (filter.page - 1) * filter.pageSize,
        take: filter.pageSize,
      }),
      this.prisma.order.count({ where }),
    ]);

    return { items, total };
  }

  /**
   * pending → paid, inside the caller's transaction. The guarded update loses safely to a
   * concurrent payment or expiry. Also counts the completed order and writes the
   * `order_paid` outbox event, so the confirmation email is sent after commit.
   */
  async confirmPayment(
    tx: Prisma.TransactionClient,
    order: Pick<OrderDetails, 'id' | 'customerId'>,
    paidAt: Date,
  ): Promise<void> {
    const { count } = await tx.order.updateMany({
      where: {
        id: order.id,
        paymentStatus: 'pending',
        expiresAt: { gt: paidAt },
      },
      data: { status: 'confirmed', paymentStatus: 'paid', paidAt },
    });

    if (count === 0) {
      assertPayable(await this.currentState(tx, order.id), paidAt);
      throw this.concurrentChange(order.id);
    }

    await this.customers.recordCompletedOrder(tx, order.customerId);

    await tx.outboxEvent.create({
      data: {
        type: 'order_paid',
        aggregateId: order.id,
        payload: { orderId: order.id },
      },
    });
  }

  /** paid → refund_pending, inside the caller's transaction. */
  async markRefundPending(
    tx: Prisma.TransactionClient,
    orderId: string,
  ): Promise<void> {
    const { count } = await tx.order.updateMany({
      where: { id: orderId, paymentStatus: 'paid' },
      data: { paymentStatus: 'refund_pending' },
    });

    if (count === 0) {
      assertRefundable(await this.currentState(tx, orderId));
      throw this.concurrentChange(orderId);
    }
  }

  /** The guarded update matched nothing although the re-read state allows it: a concurrent change won. */
  private concurrentChange(id: string): DomainError {
    return new DomainError(
      ErrorCode.InvalidStatusTransition,
      'The order was changed by another request, reload and try again',
      { id },
    );
  }

  private currentState(tx: Prisma.TransactionClient, id: string) {
    return tx.order.findUniqueOrThrow({
      where: { id },
      select: { id: true, paymentStatus: true, expiresAt: true },
    });
  }

  private async findByIdempotencyKey(
    idempotencyKey: string,
    request: OrderRequest,
  ): Promise<OrderDetails | null> {
    const existing = await this.prisma.order.findUnique({
      where: { idempotencyKey },
      include: orderDetailsInclude,
    });

    if (existing && existing.customerEmail !== normalizeEmail(request.email)) {
      throw new DomainError(
        ErrorCode.IdempotencyKeyReused,
        'This Idempotency-Key was already used for a different request',
      );
    }

    return existing;
  }
}
