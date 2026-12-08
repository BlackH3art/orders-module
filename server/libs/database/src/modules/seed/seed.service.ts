import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AppEnv, EnvironmentVariables } from '@app/config';
import { PrismaService } from '../database/prisma.service';
import { SEED_CUSTOMERS, SEED_PRODUCTS } from '../../data/seed.data';

/** Environments that get demo data. prod is never seeded. */
const SEEDED_ENVS: readonly AppEnv[] = ['dev', 'stage'];

/** Arbitrary app-wide key for the seeding advisory lock. */
const SEED_LOCK_KEY = 7_271_001;

export type SeedResult =
  | { status: 'seeded'; customers: number; products: number }
  | { status: 'skipped'; reason: 'environment' | 'not-empty' };

/**
 * Seeds customers and products once, at the first bootstrap against an empty database.
 * Runs in dev and stage only. A transaction-scoped Postgres advisory lock serialises
 * concurrent bootstraps (several api instances, or dev and stage sharing the test DB),
 * so the emptiness check and the inserts can't race.
 */
@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService<EnvironmentVariables, true>,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    const result = await this.seedIfEmpty();
    if (result.status === 'seeded') {
      this.logger.log(
        `Seeded ${result.customers} customers and ${result.products} products`,
      );
    } else {
      this.logger.log(`Seeding skipped (${result.reason})`);
    }
  }

  async seedIfEmpty(): Promise<SeedResult> {
    const appEnv = this.config.get('APP_ENV', { infer: true });
    if (!SEEDED_ENVS.includes(appEnv)) {
      return { status: 'skipped', reason: 'environment' };
    }

    return this.prisma.$transaction(async (tx) => {
      // Waits for any other process seeding right now; released on commit/rollback.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(${SEED_LOCK_KEY}::bigint)`;

      const [customers, products] = await Promise.all([
        tx.customer.count(),
        tx.product.count(),
      ]);
      if (customers > 0 || products > 0) {
        return { status: 'skipped', reason: 'not-empty' } as const;
      }

      // Nested coupon creates need one create per customer (createMany can't nest).
      for (const customer of SEED_CUSTOMERS) {
        await tx.customer.create({ data: customer });
      }
      await tx.product.createMany({ data: SEED_PRODUCTS });

      return {
        status: 'seeded',
        customers: SEED_CUSTOMERS.length,
        products: SEED_PRODUCTS.length,
      } as const;
    });
  }
}
