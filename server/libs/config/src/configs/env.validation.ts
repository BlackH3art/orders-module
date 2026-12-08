import { z } from 'zod';

export const APP_ENVS = ['dev', 'stage', 'prod'] as const;
export type AppEnv = (typeof APP_ENVS)[number];

/**
 * Single source of truth for server configuration.
 * Env vars are strings, so numbers are coerced; defaults apply when a variable is unset.
 */
export const envSchema = z.object({
  APP_ENV: z.enum(APP_ENVS).default('dev'),
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  REDIS_URL: z.url({ protocol: /^rediss?$/ }),
  PAYMENT_EXPIRY_MINUTES: z.coerce.number().int().min(1).default(10),
  EMAIL_FAILURE_RATE: z.coerce.number().min(0).max(1).default(0),
  REFUND_FAILURE_RATE: z.coerce.number().min(0).max(1).default(0),
});

export type EnvironmentVariables = z.infer<typeof envSchema>;

export function validateEnv(
  config: Record<string, unknown>,
): EnvironmentVariables {
  const result = envSchema.safeParse(config);
  if (!result.success) {
    throw new Error(
      `Invalid environment configuration:\n${z.prettifyError(result.error)}`,
    );
  }
  return result.data;
}
