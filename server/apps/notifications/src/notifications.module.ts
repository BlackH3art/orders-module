import { Module } from '@nestjs/common';
import { AppConfigModule } from '@app/config';

/**
 * Notifications consumer (no HTTP server).
 * Consumes the email queue and sends order confirmations via the mock sender.
 */
@Module({
  imports: [AppConfigModule],
  providers: [],
})
export class NotificationsModule {}
