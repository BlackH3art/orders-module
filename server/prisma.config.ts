import { existsSync } from 'node:fs';
import { defineConfig } from 'prisma/config';

// Same convention as the apps: load `.env.<APP_ENV>` (default dev) when present.
// In containers the variables come from docker compose `env_file` instead.
const envFile = `.env.${process.env.APP_ENV ?? 'dev'}`;
if (existsSync(envFile)) process.loadEnvFile(envFile);

export default defineConfig({
  schema: 'libs/database/prisma/schema.prisma',
  migrations: {
    path: 'libs/database/prisma/migrations',
  },
  datasource: {
    // Not needed by `prisma generate` (e.g. during the Docker build), required by migrate.
    url: process.env.DATABASE_URL ?? '',
  },
});
