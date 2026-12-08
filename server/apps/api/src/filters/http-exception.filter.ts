import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import { DomainError, ErrorCode, type ErrorResponseBody } from '@app/common';

/** The one place where domain error codes become HTTP statuses. */
const STATUS_BY_CODE: Record<ErrorCode, HttpStatus> = {
  VALIDATION_FAILED: HttpStatus.BAD_REQUEST,
  NOT_FOUND: HttpStatus.NOT_FOUND,
  CUSTOMER_NOT_FOUND: HttpStatus.NOT_FOUND,
  PRODUCT_NOT_FOUND: HttpStatus.UNPROCESSABLE_ENTITY,
  ORDER_NOT_FOUND: HttpStatus.NOT_FOUND,
  PRODUCT_NOT_SOLD_IN_CURRENCY: HttpStatus.UNPROCESSABLE_ENTITY,
  INSUFFICIENT_STOCK: HttpStatus.UNPROCESSABLE_ENTITY,
  COUPON_NOT_FOUND: HttpStatus.UNPROCESSABLE_ENTITY,
  COUPON_EXPIRED: HttpStatus.UNPROCESSABLE_ENTITY,
  COUPON_NOT_APPLICABLE: HttpStatus.UNPROCESSABLE_ENTITY,
  IDEMPOTENCY_KEY_REUSED: HttpStatus.UNPROCESSABLE_ENTITY,
  INVALID_STATUS_TRANSITION: HttpStatus.CONFLICT,
  ORDER_EXPIRED: HttpStatus.CONFLICT,
  INTERNAL_ERROR: HttpStatus.INTERNAL_SERVER_ERROR,
};

/**
 * Normalises every error to `{ code, message, details? }`:
 * DomainError → mapped status; Nest HttpException (e.g. unknown route) → its status;
 * anything else → 500 without leaking internals.
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const { status, body } = this.toResponse(exception);
    response.status(status).json(body);
  }

  private toResponse(exception: unknown): {
    status: number;
    body: ErrorResponseBody;
  } {
    if (exception instanceof DomainError) {
      return {
        status: STATUS_BY_CODE[exception.code],
        body: {
          code: exception.code,
          message: exception.message,
          ...(exception.details && { details: exception.details }),
        },
      };
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      return {
        status,
        body: {
          code:
            status === 404 ? ErrorCode.NotFound : ErrorCode.ValidationFailed,
          message: exception.message,
        },
      };
    }

    this.logger.error(exception);

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      body: { code: ErrorCode.InternalError, message: 'Internal server error' },
    };
  }
}
