import { applyDecorators, HttpStatus } from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';

import { ERROR_STATUS_DESCRIPTIONS } from '../constants/api-docs.constants';
import { ErrorResponseDto } from '../schemas/error-response.schema';

/** Documents the `{ code, message, details? }` error body for the given statuses. */
export const ApiErrorResponses = (...statuses: HttpStatus[]) =>
  applyDecorators(
    ...statuses.map((status) =>
      ApiResponse({
        status,
        description: ERROR_STATUS_DESCRIPTIONS[status],
        type: ErrorResponseDto,
      }),
    ),
  );
