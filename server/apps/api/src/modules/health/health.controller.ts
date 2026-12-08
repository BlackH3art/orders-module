import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { PrismaService } from '@app/database';

import { HealthResponseDto, type HealthResponse } from './health.dto.schema';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiOperation({
    operationId: 'getHealth',
    summary: 'Liveness and database reachability',
  })
  @ApiOkResponse({ type: HealthResponseDto })
  async check(): Promise<HealthResponse> {
    await this.prisma.$queryRaw`SELECT 1`;

    return { status: 'ok' };
  }
}
