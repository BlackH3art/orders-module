import { Module } from '@nestjs/common';

import { OutboxRelayProcessor } from './outbox-relay.processor';
import { OutboxRelayService } from './outbox-relay.service';

@Module({
  providers: [OutboxRelayService, OutboxRelayProcessor],
  exports: [OutboxRelayService],
})
export class OutboxRelayModule {}
