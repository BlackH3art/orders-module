import type { Queue } from 'bullmq';

import { QueueService } from './queue.service';

import { ENQUEUE_TIMEOUT_MS } from '../../constants/queue.constants';

const fakeQueue = (add: jest.Mock) =>
  ({ name: 'test', add }) as unknown as Queue<{ orderId: string }>;

describe('QueueService', () => {
  afterEach(() => jest.useRealTimers());

  it('adds jobs with a deterministic id per order, so duplicates are no-ops', async () => {
    const add = jest.fn().mockResolvedValue({});
    const service = new QueueService(
      fakeQueue(add),
      fakeQueue(add),
      fakeQueue(add),
    );
    const expiresAt = new Date(Date.now() + 60_000);

    await service.scheduleOrderExpiry('o-1', expiresAt);
    await service.enqueueOrderConfirmation('o-1');

    expect(add).toHaveBeenNthCalledWith(
      1,
      'expire-order',
      { orderId: 'o-1' },
      expect.objectContaining({ jobId: 'expire-order-o-1' }),
    );
    expect(
      (add.mock.calls[0] as [string, unknown, { delay: number }])[2].delay,
    ).toBeGreaterThan(59_000);
    expect(add).toHaveBeenNthCalledWith(
      2,
      'send-order-confirmation',
      { orderId: 'o-1' },
      { jobId: 'send-order-confirmation-o-1' },
    );
  });

  it('gives up when Redis does not answer, instead of hanging the caller', async () => {
    jest.useFakeTimers();
    const add = jest.fn(() => new Promise(() => undefined));
    const service = new QueueService(
      fakeQueue(add),
      fakeQueue(add),
      fakeQueue(add),
    );

    const pending = service.enqueueRefund('o-1');
    jest.advanceTimersByTime(ENQUEUE_TIMEOUT_MS);

    await expect(pending).rejects.toThrow('timed out');
  });
});
