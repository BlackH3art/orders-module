import { Module } from '@nestjs/common';

import { AppConfigModule } from '@app/config';
import { DatabaseModule } from '@app/database';
import { QueueModule } from '@app/queue';

import { OrderConfirmationModule } from './modules/order-confirmation/order-confirmation.module';

/**
 * Email consumer (no HTTP server). Writes only notification state, never order or
 * payment state; reads orders through OrdersService to compose emails.
 */
@Module({
  imports: [
    AppConfigModule,
    DatabaseModule,
    QueueModule,
    OrderConfirmationModule,
  ],
})
export class NotificationsModule {}
