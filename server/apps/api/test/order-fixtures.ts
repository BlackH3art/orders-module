import type { INestApplication } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { App } from 'supertest/types';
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

  /** Places an order for one regular product and returns its id. */
  const placeOrder = async (http: App): Promise<string> => {
    const res = await request(http)
      .post('/api/orders')
      .send({
        email: customer.email,
        items: [{ productId: products.regular.id, quantity: 1 }],
      })
      .expect(201);

    return (res.body as { id: string }).id;
  };

  return {
    prisma,
    customer,
    products,
    placeOrder,
    async cleanup() {
      const orders = await prisma.order.findMany({
        where: { customerId: customer.id },
        select: { id: true },
      });
      await prisma.outboxEvent.deleteMany({
        where: { aggregateId: { in: orders.map((o) => o.id) } },
      });
      await prisma.order.deleteMany({ where: { customerId: customer.id } });
      await prisma.product.deleteMany({
        where: { id: { in: Object.values(products).map((p) => p.id) } },
      });
      await prisma.customer.delete({ where: { id: customer.id } });
    },
  };
}
