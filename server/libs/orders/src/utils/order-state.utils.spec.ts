import type { OrderDetails } from '../modules/orders/orders.types';
import { allowedActions, orderEvents } from './order-state.utils';

const at = (minute: number) => new Date(Date.UTC(2026, 0, 1, 12, minute));

const order = (overrides: Partial<OrderDetails> = {}): OrderDetails =>
  ({
    paymentStatus: 'pending',
    createdAt: at(0),
    expiresAt: at(10),
    expiredAt: null,
    paymentAttempts: [],
    notifications: [],
    refund: null,
    ...overrides,
  }) as OrderDetails;

describe('allowedActions', () => {
  it('allows paying a pending order until it expires', () => {
    expect(allowedActions(order(), at(9))).toEqual(['pay']);
    // The expiry job may not have run yet: the deadline alone removes the action.
    expect(allowedActions(order(), at(10))).toEqual([]);
  });

  it('allows a refund only for a paid order', () => {
    expect(allowedActions(order({ paymentStatus: 'paid' }), at(5))).toEqual([
      'refund',
    ]);
    for (const paymentStatus of [
      'expired',
      'refund_pending',
      'refunded',
    ] as const) {
      expect(allowedActions(order({ paymentStatus }), at(5))).toEqual([]);
    }
  });
});

describe('orderEvents', () => {
  it('builds the activity timeline newest first', () => {
    const events = orderEvents(
      order({
        paymentStatus: 'paid',
        paymentAttempts: [
          {
            outcome: 'failed',
            failureReason: 'Card declined',
            createdAt: at(1),
          },
          { outcome: 'succeeded', failureReason: null, createdAt: at(2) },
        ] as OrderDetails['paymentAttempts'],
        notifications: [
          {
            status: 'sent',
            sentAt: at(3),
            recipient: 'alex@example.com',
            updatedAt: at(3),
          },
        ] as OrderDetails['notifications'],
      }),
    );

    expect(events.map((e) => e.type)).toEqual([
      'email_sent',
      'payment_succeeded',
      'payment_failed',
      'order_placed',
    ]);
    expect(events[2].message).toBe('Payment failed: Card declined');
  });

  it('includes expiry and refund outcomes', () => {
    expect(
      orderEvents(order({ expiredAt: at(10) })).map((e) => e.type),
    ).toEqual(['order_expired', 'order_placed']);

    const refunded = orderEvents(
      order({
        refund: {
          status: 'succeeded',
          requestedAt: at(5),
          processedAt: at(6),
        } as OrderDetails['refund'],
      }),
    );
    expect(refunded.map((e) => e.type)).toEqual([
      'refund_completed',
      'refund_requested',
      'order_placed',
    ]);
  });
});
