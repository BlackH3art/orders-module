import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { WorkerModule } from './worker.module';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(WorkerModule);
  app.enableShutdownHooks();
  // No HTTP listener here: keep the event loop alive until SIGTERM/SIGINT
  // (shutdown hooks close the app and exit). Queue consumers will also hold it open.
  setInterval(() => undefined, 60 * 60 * 1000);
  Logger.log('Worker started', 'Bootstrap');
}
void bootstrap();
