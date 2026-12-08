import { z } from 'zod';
import { CustomerSchema } from '@app/database';

/** Customer email as typed by a user: trimmed and lowercased, then validated. */
export const EmailInputSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(CustomerSchema.shape.email);

/** Route param holding an entity id (all ids are uuid v7). */
export const UuidParamSchema = z.uuid();

/**
 * `Idempotency-Key` header: a client-generated unique value (e.g. a uuid) per
 * user intent, so a retried request (double click, network retry) has no second effect.
 */
export const RequiredIdempotencyKeyHeaderSchema = z
  .string({ error: 'The Idempotency-Key header is required' })
  .trim()
  .min(8)
  .max(128);

export const IdempotencyKeyHeaderSchema =
  RequiredIdempotencyKeyHeaderSchema.optional();
export type IdempotencyKeyHeader = z.infer<typeof IdempotencyKeyHeaderSchema>;
