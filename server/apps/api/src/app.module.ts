import { Module } from '@nestjs/common';
import { OrdersModule } from '@app/orders';
import { PaymentsModule } from '@app/payments';
import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({
  imports: [OrdersModule, PaymentsModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
