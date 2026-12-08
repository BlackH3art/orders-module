import { Global, Module } from '@nestjs/common';

import { PrismaService } from './prisma.service';

/** Import once per app (root module); PrismaService is then injectable everywhere. */
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class DatabaseModule {}
