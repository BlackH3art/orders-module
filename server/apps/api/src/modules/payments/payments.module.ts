import { Module } from '@nestjs/common';

import { PaymentsModule as PaymentsDomainModule } from '@app/payments';

import { PaymentsController } from './payments.controller';

@Module({
  imports: [PaymentsDomainModule],
  controllers: [PaymentsController],
})
export class PaymentsModule {}
