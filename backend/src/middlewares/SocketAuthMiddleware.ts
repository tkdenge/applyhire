import { Container } from 'typedi';

import { AuthRepository } from '@repositories/auth/auth.repository';
import { AuthSessionRepository } from '@repositories/auth/authSession.repository';
import { TokenUtils } from '@utils/token.utils';
import { SocketUtils } from '@utils/socket.utils';
import { logger } from '@utils/logger';
import { UserStatus } from '@/types/enum/user-status.enum';
import type { AppSocket } from '@/types/socket.types';

export class SocketAuthMiddleware {
  public static async authenticate(socket: AppSocket, next: (error?: Error) => void): Promise<void> {
    try {
      const accessToken = SocketUtils.getAccessToken(
        socket.handshake.headers.cookie,
      );

      if (!accessToken) {
        next(new Error('Authentication required'));
        return;
      }

      let payload: ReturnType<typeof TokenUtils.verifyAccessToken>;

      try {
        payload = TokenUtils.verifyAccessToken(accessToken);
      } catch {
        next(new Error('Invalid or expired access token'));
        return;
      }

      const authRepository = Container.get(AuthRepository);
      const authSessionRepository = Container.get(AuthSessionRepository);

      const [user, session] = await Promise.all([
        authRepository.findUserById(payload.sub),
        authSessionRepository.findActiveSessionById(payload.sessionId),
      ]);

      if (!user || !session || session.user.toString() !== payload.sub) {
        next(new Error('Invalid or expired session'));
        return;
      }

      if (user.status !== UserStatus.ACTIVE || !user.isEmailVerified) {
        next(new Error('Account unavailable'));
        return;
      }

      const expiresAt = Math.min(
        payload.exp * 1000,
        session.expiresAt.getTime(),
      );

      if (expiresAt <= Date.now()) {
        next(new Error('Invalid or expired session'));
        return;
      }

      socket.data.auth = {
        userId: user._id.toString(),
        sessionId: session._id.toString(),
        role: user.role,
        expiresAt,
      };

      next();
    } catch (error: unknown) {
      const errorName = error instanceof Error ? error.name : 'UnknownError';

      logger.error(`Socket authentication failed: ${errorName}`);

      next(new Error('Unable to authenticate socket connection'));
    }
  }
}