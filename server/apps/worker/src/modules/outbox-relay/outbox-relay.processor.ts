import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger, type OnApplicationBootstrap } from '@nestjs/common';
import type { Queue } from 'bullmq';

import {
  JobName,
  OUTBOX_RELAY_INTERVAL_MS,
  QueueName,
  SWEEP_BATCH_SIZE,
} from '@app/queue';

import { OutboxRelayService } from './outbox-relay.service';

/** Repeatable `relay-outbox` job: publishes pending outbox events every few seconds. */
@Processor(QueueName.Outbox)
export class OutboxRelayProcessor
  extends WorkerHost
  implements OnApplicationBootstrap
{
  private readonly logger = new Logger(OutboxRelayProcessor.name);

  constructor(
    private readonly relay: OutboxRelayService,
    @InjectQueue(QueueName.Outbox) private readonly queue: Queue,
  ) {
    super();
  }

  async onApplicationBootstrap(): Promise<void> {
    await this.queue.upsertJobScheduler(
      JobName.RelayOutbox,
      { every: OUTBOX_RELAY_INTERVAL_MS },
      { name: JobName.RelayOutbox },
    );
  }

  async process(): Promise<number> {
    const published = await this.relay.relayBatch(SWEEP_BATCH_SIZE);

    if (published > 0) {
      this.logger.log(
        `Relayed ${published} outbox event(s) to the email queue`,
      );
    }

    return published;
  }
}
