import { Injectable } from '@nestjs/common';
import type { HealthStatus } from '@restaurant-hub/shared';

@Injectable()
export class HealthService {
  check(): HealthStatus {
    return {
      status: 'ok',
      service: 'restaurant-hub-api',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    };
  }
}
