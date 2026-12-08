import { Module } from '@nestjs/common';

import { OrdersModule } from '@app/orders';

import { OrderConfirmationProcessor } from './order-confirmation.processor';
import { OrderConfirmationService } from './order-confirmation.service';

import { MailModule } from '../mail/mail.module';

@Module({
  imports: [OrdersModule, MailModule],
  providers: [OrderConfirmationService, OrderConfirmationProcessor],
})
export class OrderConfirmationModule {}
