import { Module } from '@nestjs/common';
import { CustomersModule } from '../customers/customers.module';
import { OrdersService } from './orders.service';

@Module({
  imports: [CustomersModule],
  providers: [OrdersService],
  exports: [OrdersService],
})
export class OrdersModule {}
