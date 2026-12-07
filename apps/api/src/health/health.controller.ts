import { Controller, Get } from '@nestjs/common';
import type { ApiResponse, HealthStatus } from '@restaurant-hub/shared';
import { Public } from '../modules/auth/auth.decorators.js';
import { HealthService } from './health.service.js';

@Public()
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  check(): ApiResponse<HealthStatus> {
    return { success: true, data: this.healthService.check(), error: null };
  }
}
