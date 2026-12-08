import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import {
  IdempotencyKeyHeaderSchema,
  type IdempotencyKeyHeader,
} from '../schemas/common.schema';
import { ZodValidationPipe } from '../pipes/zod-validation.pipe';

const pipe = new ZodValidationPipe(IdempotencyKeyHeaderSchema);

/** Injects the validated, optional `Idempotency-Key` request header. */
export const IdempotencyKey = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): IdempotencyKeyHeader =>
    pipe.transform(
      ctx.switchToHttp().getRequest<Request>().headers['idempotency-key'],
    ),
);
