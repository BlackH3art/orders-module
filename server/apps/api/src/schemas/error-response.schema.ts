import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { ErrorCode } from '@app/common';

/** Body of every error response (see filters/http-exception.filter.ts). */
export const ErrorResponseSchema = z
  .object({
    code: z.enum(Object.values(ErrorCode) as [ErrorCode, ...ErrorCode[]]).meta({
      id: 'ErrorCode',
      description: 'Stable machine-readable error code',
    }),
    message: z.string().meta({ description: 'Human-readable explanation' }),
    details: z
      .record(z.string(), z.unknown())
      .optional()
      .meta({ description: 'Extra context, e.g. validation issues' }),
  })
  .meta({ id: 'ErrorResponse' });

export class ErrorResponseDto extends createZodDto(ErrorResponseSchema) {}
