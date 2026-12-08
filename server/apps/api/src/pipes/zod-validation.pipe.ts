import { Injectable, PipeTransform } from '@nestjs/common';
import { z } from 'zod';
import { DomainError, ErrorCode } from '@app/common';

/**
 * Validates and parses one request input (body, query, param or header) with a zod schema.
 * Usage: `@Body(new ZodValidationPipe(CreateOrderBodySchema)) body: CreateOrderBody`.
 * The parsed value (coerced, defaulted, trimmed) replaces the raw input.
 */
@Injectable()
export class ZodValidationPipe<T extends z.ZodType> implements PipeTransform {
  constructor(private readonly schema: T) {}

  transform(value: unknown): z.output<T> {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      throw new DomainError(
        ErrorCode.ValidationFailed,
        'Request validation failed',
        {
          issues: result.error.issues.map((issue) => ({
            path: issue.path.join('.'),
            message: issue.message,
          })),
        },
      );
    }
    return result.data;
  }
}
