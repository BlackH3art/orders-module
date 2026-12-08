import type { ErrorCode } from '../enums/error-code.enum';

/** Shape of every error response body returned by the API. */
export interface ErrorResponseBody {
  code: ErrorCode;
  message: string;
  details?: unknown;
}
