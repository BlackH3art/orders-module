import { Module } from '@nestjs/common';
import { AppConfigModule } from '@app/config';
import { DatabaseModule } from '@app/database';

/**
 * Notifications consumer (no HTTP server).
 * Consumes the email queue and sends order confirmations via the mock sender.
 */
@Module({
  imports: [AppConfigModule, DatabaseModule],
  providers: [],
})
export class NotificationsModule {}
