import { Module } from '@nestjs/common';

import { RefundsModule } from '@app/payments';

import { RefundProcessingProcessor } from './refund-processing.processor';

@Module({
  imports: [RefundsModule],
  providers: [RefundProcessingProcessor],
})
export class RefundProcessingModule {}
