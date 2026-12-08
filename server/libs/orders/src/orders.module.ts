import { Module } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { ProductsService } from './products.service';

@Module({
  providers: [OrdersService, ProductsService],
  exports: [OrdersService, ProductsService],
})
export class OrdersModule {}
