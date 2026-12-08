import { Module } from '@nestjs/common';
import { AppConfigModule } from '@app/config';
import { DatabaseModule, SeedModule } from '@app/database';
import { OrdersModule } from '@app/orders';
import { PaymentsModule } from '@app/payments';
import { CustomersController } from './customers/customers.controller';
import { HealthController } from './health/health.controller';
import { OrdersController } from './orders/orders.controller';
import { ProductsController } from './products/products.controller';

@Module({
  imports: [
    AppConfigModule,
    DatabaseModule,
    SeedModule,
    OrdersModule,
    PaymentsModule,
  ],
  controllers: [
    HealthController,
    ProductsController,
    CustomersController,
    OrdersController,
  ],
})
export class AppModule {}
