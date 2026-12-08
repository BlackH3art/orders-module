import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

import { ZodValidationPipe } from '../pipes/zod-validation.pipe';
import {
  IdempotencyKeyHeaderSchema,
  RequiredIdempotencyKeyHeaderSchema,
  type IdempotencyKeyHeader,
} from '../schemas/common.schema';

const optionalPipe = new ZodValidationPipe(IdempotencyKeyHeaderSchema);
const requiredPipe = new ZodValidationPipe(RequiredIdempotencyKeyHeaderSchema);

/**
 * Injects the validated `Idempotency-Key` request header.
 * `@IdempotencyKey({ required: true })` rejects requests without it (400).
 */
export const IdempotencyKey = createParamDecorator(
  (
    options: { required?: boolean } | undefined,
    ctx: ExecutionContext,
  ): IdempotencyKeyHeader => {
    const header = ctx.switchToHttp().getRequest<Request>().headers[
      'idempotency-key'
    ];

    return options?.required
      ? requiredPipe.transform(header)
      : optionalPipe.transform(header);
  },
);
