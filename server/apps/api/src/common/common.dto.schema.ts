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
