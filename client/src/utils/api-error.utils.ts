import { isAxiosError } from 'axios';

import type { ErrorCode, ErrorResponse } from '@api/generated/models/index.ts';

/** The API's `{ code, message, details? }` body, when the error is an API error response. */
export const getApiError = (error: unknown): ErrorResponse | undefined => {
  return isAxiosError<ErrorResponse>(error) ? error.response?.data : undefined;
};

export const hasErrorCode = (error: unknown, code: ErrorCode): boolean => {
  return getApiError(error)?.code === code;
};

/** 4xx: the request itself is wrong, so retrying it won't help. */
export const isClientError = (error: unknown): boolean => {
  const status = isAxiosError(error) ? error.response?.status : undefined;

  return status !== undefined && status >= 400 && status < 500;
};
