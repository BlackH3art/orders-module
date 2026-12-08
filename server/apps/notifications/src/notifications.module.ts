import { Module } from '@nestjs/common';
import { AppConfigModule } from '@app/config';
import { DatabaseModule } from '@app/database';
import { QueueModule } from '@app/queue';

/**
 * Notifications consumer (no HTTP server).
 * Consumes the email queue and sends order confirmations via the mock sender.
 */
@Module({
  imports: [AppConfigModule, DatabaseModule, QueueModule],
  providers: [],
})
export class NotificationsModule {}
