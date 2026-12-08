import { Module } from '@nestjs/common';

import { OrdersModule } from '@app/orders';

import { RefundsService } from './refunds.service';

@Module({
  imports: [OrdersModule],
  providers: [RefundsService],
  exports: [RefundsService],
})
export class RefundsModule {}
