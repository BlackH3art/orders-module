import { Injectable } from '@nestjs/common';
import { PrismaService, type Product } from '@app/database';

/** Read access to the (seeded, externally managed) product catalogue. */
@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  list(): Promise<Product[]> {
    return this.prisma.product.findMany({ orderBy: { name: 'asc' } });
  }
}
