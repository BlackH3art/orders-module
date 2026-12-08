import { Module } from '@nestjs/common';
import { CustomersModule as CustomersDomainModule } from '@app/orders';
import { CustomersController } from './customers.controller';

@Module({
  imports: [CustomersDomainModule],
  controllers: [CustomersController],
})
export class CustomersModule {}
