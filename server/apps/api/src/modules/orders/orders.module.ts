import { Module } from '@nestjs/common';
import { OrdersModule as OrdersDomainModule } from '@app/orders';
import { OrdersController } from './orders.controller';

@Module({
  imports: [OrdersDomainModule],
  controllers: [OrdersController],
})
export class OrdersModule {}
