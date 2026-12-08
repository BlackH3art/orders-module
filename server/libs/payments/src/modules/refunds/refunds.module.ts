import { Module } from '@nestjs/common';

import { OrdersModule } from '@app/orders';

import { RefundsService } from './refunds.service';

import { RefundProviderModule } from '../refund-provider/refund-provider.module';

@Module({
  imports: [OrdersModule, RefundProviderModule],
  providers: [RefundsService],
  exports: [RefundsService],
})
export class RefundsModule {}
