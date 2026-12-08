import { Module } from '@nestjs/common';

import { OrdersService } from './orders.service';

import { CustomersModule } from '../customers/customers.module';

@Module({
  imports: [CustomersModule],
  providers: [OrdersService],
  exports: [OrdersService],
})
export class OrdersModule {}
