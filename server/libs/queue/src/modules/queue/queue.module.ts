import { BullModule } from '@nestjs/bullmq';
import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import type { EnvironmentVariables } from '@app/config';

import { QueueService } from './queue.service';

import { DEFAULT_JOB_OPTIONS } from '../../constants/queue.constants';
import { QueueName } from '../../enums/queue-name.enum';
import { toRedisConnection } from '../../utils/redis-connection.utils';

const queues = BullModule.registerQueue(
  ...Object.values(QueueName).map((name) => ({
    name,
    defaultJobOptions: DEFAULT_JOB_OPTIONS[name],
  })),
);

/** Import once per app (root module); queues and QueueService are then injectable everywhere. */
@Global()
@Module({
  imports: [
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<EnvironmentVariables, true>) => ({
        connection: toRedisConnection(config.get('REDIS_URL', { infer: true })),
      }),
    }),
    queues,
  ],
  providers: [QueueService],
  exports: [queues, QueueService],
})
export class QueueModule {}
