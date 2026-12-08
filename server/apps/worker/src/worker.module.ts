import { Module } from '@nestjs/common';

import { AppConfigModule } from '@app/config';
import { DatabaseModule } from '@app/database';
import { QueueModule } from '@app/queue';

import { PaymentExpiryModule } from './modules/payment-expiry/payment-expiry.module';

/** Background processing (no HTTP server): queue processors and their repeatable sweeps. */
@Module({
  imports: [AppConfigModule, DatabaseModule, QueueModule, PaymentExpiryModule],
})
export class WorkerModule {}
