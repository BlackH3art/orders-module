/**
 * Business errors raised by domain code (libs). They carry a stable machine-readable `code`
 * that clients map to copy; the API translates codes to HTTP statuses in one place
 * (apps/api/src/common/http-exception.filter.ts), so libs stay HTTP-agnostic.
 */
export const ErrorCode = {
  ValidationFailed: 'VALIDATION_FAILED',
  NotFound: 'NOT_FOUND',
  CustomerNotFound: 'CUSTOMER_NOT_FOUND',
  ProductNotFound: 'PRODUCT_NOT_FOUND',
  OrderNotFound: 'ORDER_NOT_FOUND',
  ProductNotSoldInCurrency: 'PRODUCT_NOT_SOLD_IN_CURRENCY',
  InsufficientStock: 'INSUFFICIENT_STOCK',
  CouponNotFound: 'COUPON_NOT_FOUND',
  CouponExpired: 'COUPON_EXPIRED',
  CouponNotApplicable: 'COUPON_NOT_APPLICABLE',
  IdempotencyKeyReused: 'IDEMPOTENCY_KEY_REUSED',
  InvalidStatusTransition: 'INVALID_STATUS_TRANSITION',
  OrderExpired: 'ORDER_EXPIRED',
  InternalError: 'INTERNAL_ERROR',
} as const;
export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];

export class DomainError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
    readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'DomainError';
  }
}

/** Shape of every error response body returned by the API. */
export interface ErrorResponseBody {
  code: ErrorCode;
  message: string;
  details?: unknown;
}
