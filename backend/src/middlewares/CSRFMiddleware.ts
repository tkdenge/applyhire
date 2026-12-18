import type { Request, Response, NextFunction } from 'express';

import { FRONT_END_URL, IS_DEVELOPMENT, PORT } from '@config';
import { ResponseCode } from '@/types/enum/code-enum';
import Utility from '@utils/index.utils';

export class CSRFMiddleware {
  private static readonly safeMethods = new Set([
    'GET',
    'HEAD',
    'OPTIONS',
  ]);

  private static readonly allowedOrigins = new Set([
    new URL(FRONT_END_URL).origin,
    ...(IS_DEVELOPMENT ? [`http://localhost:${PORT}`] : []),
  ]);

  public static protect(req: Request, res: Response, next: NextFunction): void {
    if (CSRFMiddleware.safeMethods.has(req.method.toUpperCase())) {
      next();
      return;
    }

    const origin = req.get('origin');

    if (!origin || !CSRFMiddleware.allowedOrigins.has(origin)) {
      Utility.handleError(res, 'Request origin is not allowed', ResponseCode.FORBIDDEN);
      return;
    }

    next();
  }
}