import { DomainError } from '@app/common';

import { assertPayable, assertRefundable } from './order-transitions.utils';

const at = (minute: number) => new Date(Date.UTC(2026, 0, 1, 12, minute));

const order = (
  paymentStatus: Parameters<typeof assertPayable>[0]['paymentStatus'],
) => ({
  id: 'order-1',
  paymentStatus,
  expiresAt: at(10),
});

const codeOf = (fn: () => void): string | undefined => {
  try {
    fn();
  } catch (error) {
    return (error as DomainError).code;
  }

  return undefined;
};

describe('assertPayable', () => {
  it('allows paying a pending order before its deadline', () => {
    expect(
      codeOf(() => assertPayable(order('pending'), at(9))),
    ).toBeUndefined();
  });

  it('rejects payment at or after the deadline, even before the expiry job runs', () => {
    expect(codeOf(() => assertPayable(order('pending'), at(10)))).toBe(
      'ORDER_EXPIRED',
    );
    expect(codeOf(() => assertPayable(order('expired'), at(5)))).toBe(
      'ORDER_EXPIRED',
    );
  });

  it.each(['paid', 'refund_pending', 'refunded'] as const)(
    'rejects paying a %s order',
    (status) => {
      expect(codeOf(() => assertPayable(order(status), at(5)))).toBe(
        'INVALID_STATUS_TRANSITION',
      );
    },
  );
});

describe('assertRefundable', () => {
  it('allows refunding a paid order only', () => {
    expect(codeOf(() => assertRefundable(order('paid')))).toBeUndefined();

    for (const status of [
      'pending',
      'expired',
      'refund_pending',
      'refunded',
    ] as const) {
      expect(codeOf(() => assertRefundable(order(status)))).toBe(
        'INVALID_STATUS_TRANSITION',
      );
    }
  });
});
