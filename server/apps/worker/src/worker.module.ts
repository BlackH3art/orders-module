import { Module } from '@nestjs/common';
import { OrdersModule } from '@app/orders';

/**
 * Background-processing application (no HTTP server).
 * Queue processors (payment expiry, refunds, outbox relay) and scheduled jobs
 * (overdue-order reconciliation) are registered here.
 */
@Module({
  imports: [OrdersModule],
  providers: [],
})
export class WorkerModule {}
