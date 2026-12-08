import type { DefaultJobOptions } from 'bullmq';

import { QueueName } from '../enums/queue-name.enum';

/** How often the worker expires overdue orders whose delayed job was missed. */
export const EXPIRY_SWEEP_INTERVAL_MS = 60_000;

/** How often the worker relays unpublished outbox events to the email queue. */
export const OUTBOX_RELAY_INTERVAL_MS = 2_000;

/** How often the worker processes refunds whose job was missed. */
export const REFUND_SWEEP_INTERVAL_MS = 60_000;

/** A refund is picked up by the sweep only after this long, so it doesn't race the job. */
export const REFUND_SWEEP_GRACE_MS = 60_000;

/** Simulated provider latency before a requested refund is processed. */
export const REFUND_PROCESSING_DELAY_MS = 3_000;

/**
 * Producers give up after this long, so an unreachable Redis never hangs an HTTP request
 * (BullMQ otherwise waits for the connection). Callers log it; the worker sweeps catch up.
 */
export const ENQUEUE_TIMEOUT_MS = 2_000;

/** Max orders/refunds/events handled by one sweep or relay run. */
export const SWEEP_BATCH_SIZE = 100;

const KEEP_COMPLETED = { removeOnComplete: { count: 1000 } };

/** Failed jobs are kept (`removeOnFail: false`): the failed set works as a dead-letter queue. */
export const DEFAULT_JOB_OPTIONS: Record<QueueName, DefaultJobOptions> = {
  [QueueName.PaymentExpiry]: {
    ...KEEP_COMPLETED,
    attempts: 5,
    backoff: { type: 'exponential', delay: 1_000 },
    removeOnFail: false,
  },
  [QueueName.Outbox]: {
    removeOnComplete: { count: 100 },
    removeOnFail: { count: 100 },
    attempts: 1,
  },
  [QueueName.Email]: {
    ...KEEP_COMPLETED,
    attempts: 6,
    backoff: { type: 'exponential', delay: 2_000 },
    removeOnFail: false,
  },
  [QueueName.Refunds]: {
    ...KEEP_COMPLETED,
    attempts: 5,
    backoff: { type: 'exponential', delay: 2_000 },
    removeOnFail: false,
  },
};
