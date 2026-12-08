import { Module } from '@nestjs/common';

import { AppConfigModule } from '@app/config';
import { DatabaseModule } from '@app/database';
import { QueueModule } from '@app/queue';

import { OutboxRelayModule } from './modules/outbox-relay/outbox-relay.module';
import { PaymentExpiryModule } from './modules/payment-expiry/payment-expiry.module';

/** Background processing (no HTTP server): queue processors and their repeatable sweeps. */
@Module({
  imports: [
    AppConfigModule,
    DatabaseModule,
    QueueModule,
    PaymentExpiryModule,
    OutboxRelayModule,
  ],
})
export class WorkerModule {}
