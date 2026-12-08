import type { INestApplicationContext } from '@nestjs/common';
import { randomUUID } from 'node:crypto';

import { PrismaService } from '@app/database';
import { OrdersService } from '@app/orders';

/**
 * Throwaway customer + product for worker tests (no HTTP: orders are placed through
 * OrdersService). `cleanup()` removes everything they created.
 */
export async function createWorkerFixtures(app: INestApplicationContext) {
  const prisma = app.get(PrismaService);
  const orders = app.get(OrdersService);
  const tag = randomUUID().slice(0, 8);

  const customer = await prisma.customer.create({
    data: {
      name: `Worker test ${tag}`,
      email: `worker-${tag}@example.com`,
      deliveryCountry: 'GB',
      orderCurrency: 'GBP',
    },
  });

  const product = await prisma.product.create({
    data: {
      name: `Worker product ${tag}`,
      shortDescription: 'worker e2e fixture',
      inStock: 10,
      priceGbpMinor: 10000,
    },
  });

  /** Places an order for `quantity` of the fixture product; returns its id. */
  const placeOrder = async (quantity = 2): Promise<string> => {
    const { order } = await orders.create({
      email: customer.email,
      items: [{ productId: product.id, quantity }],
    });

    return order.id;
  };

  /** Moves an order's payment deadline into the past. */
  const makeOverdue = (orderId: string) =>
    prisma.order.update({
      where: { id: orderId },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });

  const stock = async () =>
    (await prisma.product.findUniqueOrThrow({ where: { id: product.id } }))
      .inStock;

  return {
    prisma,
    customer,
    product,
    placeOrder,
    makeOverdue,
    stock,
    async cleanup() {
      const ids = (
        await prisma.order.findMany({
          where: { customerId: customer.id },
          select: { id: true },
        })
      ).map((o) => o.id);

      await prisma.outboxEvent.deleteMany({
        where: { aggregateId: { in: ids } },
      });
      await prisma.order.deleteMany({ where: { customerId: customer.id } });
      await prisma.product.delete({ where: { id: product.id } });
      await prisma.customer.delete({ where: { id: customer.id } });
    },
  };
}
