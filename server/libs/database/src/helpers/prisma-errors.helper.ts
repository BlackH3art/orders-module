import { Prisma } from '../generated/prisma/client';

/** Unique constraint violation (P2002), e.g. two concurrent requests with the same idempotency key. */
export function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  );
}
