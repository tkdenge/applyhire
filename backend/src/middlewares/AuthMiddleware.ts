import { Container } from 'typedi';
import type { Request, Response, NextFunction } from 'express';

import { AuthRepository } from '@repositories/auth/auth.repository';
import { AuthSessionRepository } from '@repositories/auth/authSession.repository';
import type { IAccessTokenPayload } from '@/types/auth.types';
import { ResponseCode } from '@/types/enum/code-enum';
import { UserStatus } from '@/types/enum/user-status.enum';
import { CookieUtils } from '@utils/cookie.utils';
import { TokenUtils } from '@utils/token.utils';
import Utility from '@utils/index.utils';

export class AuthMiddleware {
  public static async authenticate(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const cookie: unknown = req.cookies?.[CookieUtils.ACCESS_TOKEN_COOKIE];

      if (typeof cookie !== 'string' || !cookie) {
        Utility.handleError(res, 'Authentication required', ResponseCode.UNAUTHORIZED);
        return;
      }

      let payload: IAccessTokenPayload;

      try {
        payload = TokenUtils.verifyAccessToken(cookie);
      } catch {
        Utility.handleError(res, 'Invalid or expired access token', ResponseCode.UNAUTHORIZED);
        return;
      }

      const authRepository = Container.get(AuthRepository);
      const authSessionRepository = Container.get(AuthSessionRepository);

      const [user, session] = await Promise.all([
        authRepository.findUserById(payload.sub),
        authSessionRepository.findActiveSessionById(payload.sessionId),
      ]);

      if (!session || session.user.toString() !== payload.sub || !user) {
        Utility.handleError(res, 'Invalid or expired session', ResponseCode.UNAUTHORIZED);
        return;
      }

      if (user.status !== UserStatus.ACTIVE) {
        Utility.handleError(res, 'Your account is currently unavailable', ResponseCode.FORBIDDEN);
        return;
      }

      if (!user.isEmailVerified) {
        Utility.handleError(res, 'Email verification required', ResponseCode.FORBIDDEN);
        return;
      }

      req.auth = {
        userId: user._id.toString(),
        sessionId: session._id.toString(),
        role: user.role,
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
          isEmailVerified: user.isEmailVerified,
          emailVerifiedAt: user.emailVerifiedAt,
          lastLoginAt: user.lastLoginAt,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        },
      };

      next();
    } catch (error: unknown) {
      next(error);
    }
  }
}