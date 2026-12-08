import { Module } from '@nestjs/common';
import { AppConfigModule } from '@app/config';
import { DatabaseModule, SeedModule } from '@app/database';
import { CustomersModule } from './modules/customers/customers.module';
import { HealthModule } from './modules/health/health.module';
import { OrdersModule } from './modules/orders/orders.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { ProductsModule } from './modules/products/products.module';

@Module({
  imports: [
    AppConfigModule,
    DatabaseModule,
    SeedModule,
    HealthModule,
    ProductsModule,
    CustomersModule,
    OrdersModule,
    PaymentsModule,
  ],
})
export class AppModule {}
