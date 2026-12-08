import { HttpStatus } from '@nestjs/common';

/** Descriptions of documented error statuses (see decorators/api-error-responses.decorator.ts). */
export const ERROR_STATUS_DESCRIPTIONS: Partial<Record<HttpStatus, string>> = {
  [HttpStatus.BAD_REQUEST]: 'Request validation failed (VALIDATION_FAILED)',
  [HttpStatus.NOT_FOUND]: 'Customer or order not found',
  [HttpStatus.CONFLICT]:
    'Not allowed in the current status (INVALID_STATUS_TRANSITION, ORDER_EXPIRED)',
  [HttpStatus.UNPROCESSABLE_ENTITY]:
    'Business rule violated (stock, coupon, currency, idempotency key)',
};

export const OPENAPI_TITLE = 'Orders API';

export const OPENAPI_VERSION = '1.0.0';

export const OPENAPI_DESCRIPTION =
  'Orders module: products, customer lookup, quotes, orders, simulated payments and refunds. ' +
  'Errors always use the ErrorResponse body. Amounts are integer minor units.';

/** Swagger UI path and JSON spec path, under the global `api` prefix. */
export const OPENAPI_UI_PATH = 'docs';
export const OPENAPI_JSON_PATH = 'docs/openapi.json';
