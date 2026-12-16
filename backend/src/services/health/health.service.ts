import { APP_NAME, API_VERSION } from '@config';
import { getDatabaseStatus, isDatabaseConnected } from '@database';
import type { IHealthService, IHealthStatus } from '@interfaces/health/IHealthService.interface';

export class HealthService implements IHealthService {
  public getHealth(): IHealthStatus {
    const isHealthy = isDatabaseConnected();

    return {
      service: APP_NAME,
      version: API_VERSION,
      status: isHealthy ? 'healthy' : 'unhealthy',
      database: getDatabaseStatus(),
      uptime: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    };
  }
}