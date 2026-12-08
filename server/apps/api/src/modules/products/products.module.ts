import { Module } from '@nestjs/common';
import { ProductsModule as ProductsDomainModule } from '@app/orders';
import { ProductsController } from './products.controller';

@Module({
  imports: [ProductsDomainModule],
  controllers: [ProductsController],
})
export class ProductsModule {}
