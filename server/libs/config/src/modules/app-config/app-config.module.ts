import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { validateEnv } from '../../configs/env.validation';

/**
 * Loads `.env.<APP_ENV>` (default `dev`) from the server root for local runs.
 * In containers (stage/prod) the variables come from docker compose `env_file`,
 * and the missing file is ignored. Real environment variables always win.
 */
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      envFilePath: `.env.${process.env.APP_ENV ?? 'dev'}`,
      validate: validateEnv,
    }),
  ],
})
export class AppConfigModule {}
