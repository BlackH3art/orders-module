import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { EnvironmentVariables } from '@app/config';
import { AppModule } from './app.module';
import { configureApp } from './settings/app.setup';

async function bootstrap() {
  const app = configureApp(await NestFactory.create(AppModule));

  const config = app.get(ConfigService<EnvironmentVariables, true>);
  const port = config.get('PORT', { infer: true });
  await app.listen(port);
  Logger.log(
    `API listening on :${port} (env: ${config.get('APP_ENV', { infer: true })})`,
    'Bootstrap',
  );
}
void bootstrap();
