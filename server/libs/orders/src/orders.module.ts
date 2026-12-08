import { Module } from '@nestjs/common';
import { CustomersService } from './customers.service';
import { OrdersService } from './orders.service';
import { ProductsService } from './products.service';

@Module({
  providers: [CustomersService, OrdersService, ProductsService],
  exports: [CustomersService, OrdersService, ProductsService],
})
export class OrdersModule {}
