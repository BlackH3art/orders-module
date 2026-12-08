import { Module } from '@nestjs/common';
import { AppConfigModule } from '@app/config';
import { DatabaseModule } from '@app/database';
import { QueueModule } from '@app/queue';
import { OrdersModule } from '@app/orders';

/**
 * Background-processing application (no HTTP server).
 * Queue processors (payment expiry, refunds, outbox relay) and scheduled jobs
 * (overdue-order reconciliation) are registered here.
 */
@Module({
  imports: [AppConfigModule, DatabaseModule, QueueModule, OrdersModule],
  providers: [],
})
export class WorkerModule {}
