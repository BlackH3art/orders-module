import { Module } from '@nestjs/common';

import { RefundsModule as RefundsDomainModule } from '@app/payments';

import { RefundsController } from './refunds.controller';

@Module({
  imports: [RefundsDomainModule],
  controllers: [RefundsController],
})
export class RefundsModule {}
