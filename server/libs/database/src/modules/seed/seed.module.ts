import { Module } from '@nestjs/common';

import { SeedService } from './seed.service';

/**
 * Seeds demo customers and products at first bootstrap (dev/stage, empty DB only).
 * Imported by the api app only, so exactly one kind of process owns seeding.
 */
@Module({
  providers: [SeedService],
})
export class SeedModule {}
