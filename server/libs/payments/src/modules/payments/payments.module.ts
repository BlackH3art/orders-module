import { Module } from '@nestjs/common';

import { OrdersModule } from '@app/orders';

import { PaymentsService } from './payments.service';

@Module({
  imports: [OrdersModule],
  providers: [PaymentsService],
  exports: [PaymentsService],
})
export class PaymentsModule {}
