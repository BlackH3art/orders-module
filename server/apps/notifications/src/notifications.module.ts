import { Module } from '@nestjs/common';

/**
 * Notifications consumer (no HTTP server).
 * Consumes the email queue and sends order confirmations via the mock sender.
 */
@Module({
  imports: [],
  providers: [],
})
export class NotificationsModule {}
