import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DomainError, ErrorCode } from '@app/common';
import type { EnvironmentVariables } from '@app/config';
import { Prisma, PrismaService } from '@app/database';
import {
  orderDetailsInclude,
  orderSummaryInclude,
} from '../../constants/order-includes.constants';
import { normalizeEmail } from '../../utils/email.utils';
import { calculateQuote, mergeItems } from '../../utils/pricing.utils';
import { CustomersService } from '../customers/customers.service';
import type {
  CreateOrderResult,
  ListOrdersFilter,
  OrderPage,
  OrderDetails,
  OrderRequest,
  Quote,
} from './orders.types';

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly customers: CustomersService,
    private readonly config: ConfigService<EnvironmentVariables, true>,
  ) {}

  /** Prices an order without side effects (checkout summary). Same rules as placing it. */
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
            // Lost a race with a concurrent order for the last items.
            throw new DomainError(
              ErrorCode.InsufficientStock,
              'Not enough stock left for this order',
              { productId, requested: quantity },
            );
          }
        }

        const createdAt = new Date();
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
            expiresAt: new Date(createdAt.getTime() + expiryMinutes * 60_000),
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
      // Two concurrent requests with the same key: the loser returns the winner's order.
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

  /** @throws DomainError ORDER_NOT_FOUND */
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

  /** A customer's orders, newest first. An unknown email simply has no orders. */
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

  /** @throws DomainError IDEMPOTENCY_KEY_REUSED when the key belongs to another customer's order */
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

function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  );
}
