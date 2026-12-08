import { Module } from '@nestjs/common';
import { AppConfigModule } from '@app/config';
import { OrdersModule } from '@app/orders';
import { PaymentsModule } from '@app/payments';
import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({
  imports: [AppConfigModule, OrdersModule, PaymentsModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
