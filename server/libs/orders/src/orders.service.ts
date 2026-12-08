import { Injectable } from '@nestjs/common';
import { PrismaService } from '@app/database';
import { CustomersService } from './customers.service';
import type { OrderRequest, Quote } from './orders.types';
import { calculateQuote, mergeItems } from './pricing';

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly customers: CustomersService,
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
}
