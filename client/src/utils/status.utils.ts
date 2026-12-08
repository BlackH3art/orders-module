import { PaymentStatus } from '@api/generated/models/index.ts';

export const isPaymentStatus = (value: unknown): value is PaymentStatus => {
  return Object.values<unknown>(PaymentStatus).includes(value);
};
