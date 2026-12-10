import { ErrorCode } from '@api/generated/models/index.ts';

/** Quote/order errors caused by the coupon (shown on the coupon card). */
export const COUPON_ERROR_CODES: readonly ErrorCode[] = [
  ErrorCode.COUPON_NOT_FOUND,
  ErrorCode.COUPON_EXPIRED,
  ErrorCode.COUPON_NOT_APPLICABLE,
];
