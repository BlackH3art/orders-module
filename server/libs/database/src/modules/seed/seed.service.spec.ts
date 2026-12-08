import type { ConfigService } from '@nestjs/config';
import type { AppEnv, EnvironmentVariables } from '@app/config';
import type { PrismaService } from '../database/prisma.service';
import { SEED_CUSTOMERS, SEED_PRODUCTS } from '../../data/seed.data';
import { SeedService } from './seed.service';

function setup(appEnv: AppEnv, existing = { customers: 0, products: 0 }) {
  const tx = {
    $executeRaw: jest.fn().mockResolvedValue(1),
    customer: {
      count: jest.fn().mockResolvedValue(existing.customers),
      create: jest.fn().mockResolvedValue({}),
    },
    product: {
      count: jest.fn().mockResolvedValue(existing.products),
      createMany: jest.fn().mockResolvedValue({ count: SEED_PRODUCTS.length }),
    },
  };
  const transaction = jest.fn((fn: (t: typeof tx) => Promise<unknown>) =>
    fn(tx),
  );
  const prisma = { $transaction: transaction } as unknown as PrismaService;
  const config = {
    get: jest.fn().mockReturnValue(appEnv),
  } as unknown as ConfigService<EnvironmentVariables, true>;

  return { service: new SeedService(prisma, config), transaction, tx };
}

describe('SeedService.seedIfEmpty', () => {
  it.each<AppEnv>(['dev', 'stage'])(
    'seeds customers (with coupons) and products into an empty %s database',
    async (env) => {
      const { service, tx } = setup(env);

      await expect(service.seedIfEmpty()).resolves.toEqual({
        status: 'seeded',
        customers: SEED_CUSTOMERS.length,
        products: SEED_PRODUCTS.length,
      });
      expect(tx.$executeRaw).toHaveBeenCalledTimes(1); // advisory lock taken first
      expect(tx.customer.create).toHaveBeenCalledTimes(SEED_CUSTOMERS.length);
      expect(tx.product.createMany).toHaveBeenCalledWith({
        data: SEED_PRODUCTS,
      });
    },
  );

  it('never touches the prod database', async () => {
    const { service, transaction } = setup('prod');

    await expect(service.seedIfEmpty()).resolves.toEqual({
      status: 'skipped',
      reason: 'environment',
    });
    expect(transaction).not.toHaveBeenCalled();
  });

  it.each([
    { customers: 3, products: 0 },
    { customers: 0, products: 6 },
  ])('skips when data already exists (%o)', async (existing) => {
    const { service, tx } = setup('dev', existing);

    await expect(service.seedIfEmpty()).resolves.toEqual({
      status: 'skipped',
      reason: 'not-empty',
    });
    expect(tx.customer.create).not.toHaveBeenCalled();
    expect(tx.product.createMany).not.toHaveBeenCalled();
  });
});
