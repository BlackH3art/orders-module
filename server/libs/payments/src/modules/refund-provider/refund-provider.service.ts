import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import type { EnvironmentVariables } from '@app/config';
import type { Refund } from '@app/database';

import { RefundProviderError } from '../../errors/refund-provider.error';

/**
 * Simulated payment provider refund API. Fails at random with REFUND_FAILURE_RATE (0–1)
 * to demonstrate retries. A real provider would take the refund id as idempotency key,
 * so a retried or duplicate call never refunds twice.
 */
@Injectable()
export class RefundProviderService {
  constructor(
    private readonly config: ConfigService<EnvironmentVariables, true>,
  ) {}

  async refund(
    refund: Pick<Refund, 'id' | 'amountMinor' | 'currency'>,
  ): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 50));

    if (
      Math.random() < this.config.get('REFUND_FAILURE_RATE', { infer: true })
    ) {
      throw new RefundProviderError(
        `Simulated provider failure refunding ${refund.id}: 503 service unavailable`,
      );
    }
  }
}
