import { Module } from '@nestjs/common';

import { OrdersModule } from '@app/orders';

import { PaymentExpiryProcessor } from './payment-expiry.processor';

@Module({
  imports: [OrdersModule],
  providers: [PaymentExpiryProcessor],
})
export class PaymentExpiryModule {}
