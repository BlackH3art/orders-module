import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '@app/database';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  /** Liveness + DB reachability, for load balancers and container healthchecks. */
  @Get()
  async check(): Promise<{ status: 'ok' }> {
    await this.prisma.$queryRaw`SELECT 1`;
    return { status: 'ok' };
  }
}
