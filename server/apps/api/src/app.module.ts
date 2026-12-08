import { Module } from '@nestjs/common';
import { AppConfigModule } from '@app/config';
import { DatabaseModule, SeedModule } from '@app/database';
import { QueueModule } from '@app/queue';
import { CustomersModule } from './modules/customers/customers.module';
import { HealthModule } from './modules/health/health.module';
import { OrdersModule } from './modules/orders/orders.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { ProductsModule } from './modules/products/products.module';
import { RefundsModule } from './modules/refunds/refunds.module';

@Module({
  imports: [
    AppConfigModule,
    DatabaseModule,
    QueueModule,
    SeedModule,
    HealthModule,
    ProductsModule,
    CustomersModule,
    OrdersModule,
    PaymentsModule,
    RefundsModule,
  ],
})
export class AppModule {}
