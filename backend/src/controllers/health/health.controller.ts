import { Container } from 'typedi';
import type { Request, Response, NextFunction } from 'express';
import { HEALTH_SERVICE_TOKEN } from '@interfaces/health/IHealthService.interface';
import { ResponseCode } from '@/types/enum/code-enum';
import Utility from '@utils/index.utils';

export class HealthController {
  private get health() {
    return Container.get(HEALTH_SERVICE_TOKEN);
  }

  public getHealth = (_req: Request, res: Response, next: NextFunction): void => {
    try {
      const health = this.health.getHealth();

      if (health.status === 'unhealthy') {
        Utility.handleError(res, 'Service is unavailable', ResponseCode.SERVICE_UNAVAILABLE);
        return;
      }

      Utility.handleSuccess(res, 'Service is healthy', health, ResponseCode.SUCCESS);
    } catch (error: unknown) {
      next(error);
    }
  };
}