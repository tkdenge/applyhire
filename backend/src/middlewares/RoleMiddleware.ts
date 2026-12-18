import type { Request, Response, NextFunction, RequestHandler } from 'express';

import type { UserRole } from '@/types/enum/user-role.enum';
import { ResponseCode } from '@/types/enum/code-enum';
import Utility from '@utils/index.utils';

export class RoleMiddleware {
  public static authorizeRoles(...allowedRoles: UserRole[]): RequestHandler {
    return (req: Request, res: Response, next: NextFunction): void => {
      if (!req.auth) {
        Utility.handleError(res, 'Authentication required', ResponseCode.UNAUTHORIZED);
        return;
      }

      if (!allowedRoles.includes(req.auth.role)) {
        Utility.handleError(res, 'You do not have permission to access this resource', ResponseCode.FORBIDDEN);
        return;
      }

      next();
    };
  }
}