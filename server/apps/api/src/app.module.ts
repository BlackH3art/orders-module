import { Module } from '@nestjs/common';
import { AppConfigModule } from '@app/config';
import { DatabaseModule, SeedModule } from '@app/database';
import { OrdersModule } from '@app/orders';
import { PaymentsModule } from '@app/payments';
import { HealthController } from './health/health.controller';

@Module({
  imports: [
    AppConfigModule,
    DatabaseModule,
    SeedModule,
    OrdersModule,
    PaymentsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
