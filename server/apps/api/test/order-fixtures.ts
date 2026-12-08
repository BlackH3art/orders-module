import type { INestApplication } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { PrismaService, type Product } from '@app/database';

/**
 * Throwaway customer + products per test file, so order tests never consume the
 * seeded demo stock. `cleanup()` removes everything they created.
 */
export async function createOrderFixtures(app: INestApplication) {
  const prisma = app.get(PrismaService);
  const tag = randomUUID().slice(0, 8);

  const customer = await prisma.customer.create({
    data: {
      name: `Test ${tag}`,
      email: `test-${tag}@example.com`,
      deliveryCountry: 'GB',
      orderCurrency: 'GBP',
      discountCoupons: {
        create: [{ code: 'TEST10', discountPercentage: 10, category: null }],
      },
    },
  });

  const product = (data: Partial<Product>) =>
    prisma.product.create({
      data: {
        name: `Test product ${tag}`,
        shortDescription: 'e2e fixture',
        inStock: 10,
        priceGbpMinor: 10000,
        priceEurMinor: 12000,
        ...data,
      },
    });

  const products = {
    regular: await product({ name: `Regular ${tag}`, inStock: 10 }),
    lastOne: await product({ name: `Last one ${tag}`, inStock: 1 }),
    backorder: await product({
      name: `Backorder ${tag}`,
      inStock: 0,
      allowSellingWhenOutOfStock: true,
    }),
  };

  return {
    prisma,
    customer,
    products,
    async cleanup() {
      await prisma.order.deleteMany({ where: { customerId: customer.id } });
      await prisma.product.deleteMany({
        where: { id: { in: Object.values(products).map((p) => p.id) } },
      });
      await prisma.customer.delete({ where: { id: customer.id } });
    },
  };
}
