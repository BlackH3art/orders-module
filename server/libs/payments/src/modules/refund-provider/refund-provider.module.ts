import { Module } from '@nestjs/common';

import { RefundProviderService } from './refund-provider.service';

@Module({
  providers: [RefundProviderService],
  exports: [RefundProviderService],
})
export class RefundProviderModule {}
