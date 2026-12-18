import { Container } from 'typedi';

import type { ISocketService } from '@interfaces/socket/ISocketService.interface';
import { SocketAuthMiddleware } from '@middlewares/SocketAuthMiddleware';
import { AuthRepository } from '@repositories/auth/auth.repository';
import { AuthSessionRepository } from '@repositories/auth/authSession.repository';
import type { AppSocket, AppSocketServer, IServerToClientEvents } from '@/types/socket.types';
import { SocketEvent } from '@/types/enum/socket-event.enum';
import { UserStatus } from '@/types/enum/user-status.enum';
import { SocketUtils } from '@utils/socket.utils';
import { logger } from '@utils/logger';

export class SocketService implements ISocketService {
  private readonly sessionValidationIntervalMs = 30000;
  private initialized = false;

  constructor(private readonly io: AppSocketServer) {}

  public initialize(): void {
    if (this.initialized) {
      return;
    }

    this.initialized = true;

    this.io.use(SocketAuthMiddleware.authenticate);

    this.io.on('connection', socket => {
      void this.handleConnection(socket).catch((error: unknown) => {
        const errorName = error instanceof Error ? error.name : 'UnknownError';

        logger.error(`Socket connection initialization failed: ${errorName}`);

        socket.disconnect(true);
      });
    });

    logger.info('Socket authentication initialized');
  }

  public emitToUser<T extends keyof IServerToClientEvents>(
    userId: string,
    event: T,
    ...args: Parameters<IServerToClientEvents[T]>
  ): void {
    this.io.to(SocketUtils.getUserRoom(userId)).emit(event, ...args);
  }

  public disconnectSession(sessionId: string): void {
    const room = SocketUtils.getSessionRoom(sessionId);

    this.io.to(room).emit(SocketEvent.SESSION_REVOKED, {
      message: 'Your authentication session has been revoked',
    });

    this.io.in(room).disconnectSockets(true);
  }

  public disconnectUser(userId: string): void {
    const room = SocketUtils.getUserRoom(userId);

    this.io.to(room).emit(SocketEvent.SESSION_REVOKED, {
      message: 'Your authentication sessions have been revoked',
    });

    this.io.in(room).disconnectSockets(true);
  }

  private async handleConnection(socket: AppSocket): Promise<void> {
    const { userId, sessionId, expiresAt } = socket.data.auth;

    const remainingTime = expiresAt - Date.now();

    if (remainingTime <= 0) {
      this.expireConnection(socket);
      return;
    }

    let validationInProgress = false;

    const expirationTimer = setTimeout(() => {
      this.expireConnection(socket);
    }, remainingTime);

    const validationTimer = setInterval(() => {
      if (validationInProgress || !socket.connected) {
        return;
      }

      validationInProgress = true;

      void this.validateSession(socket)
        .catch((error: unknown) => {
          const errorName = error instanceof Error ? error.name : 'UnknownError';

          logger.error(`Socket session validation failed: ${errorName}`);

          socket.disconnect(true);
        })
        .finally(() => {
          validationInProgress = false;
        });
    }, this.sessionValidationIntervalMs);

    expirationTimer.unref();
    validationTimer.unref();

    socket.once('disconnect', reason => {
      clearTimeout(expirationTimer);
      clearInterval(validationTimer);

      logger.debug(`Socket disconnected: ${reason}`);
    });

    await socket.join([
      SocketUtils.getUserRoom(userId),
      SocketUtils.getSessionRoom(sessionId),
    ]);

    if (!socket.connected) {
      return;
    }

    const isValidSession = await this.validateSession(socket);

    if (!isValidSession || !socket.connected) {
      return;
    }

    socket.on('socket:ping', callback => {
      if (typeof callback === 'function') {
        callback(new Date().toISOString());
      }
    });

    socket.emit(SocketEvent.CONNECTED, {
      userId,
      connectedAt: new Date().toISOString(),
    });

    logger.debug('Authenticated socket connected');
  }

  private async validateSession(socket: AppSocket): Promise<boolean> {
    const { userId, sessionId, expiresAt } = socket.data.auth;

    if (expiresAt <= Date.now()) {
      this.expireConnection(socket);
      return false;
    }

    const authRepository = Container.get(AuthRepository);
    const authSessionRepository = Container.get(AuthSessionRepository);

    const [user, session] = await Promise.all([
      authRepository.findUserById(userId),
      authSessionRepository.findActiveSessionById(sessionId),
    ]);

    if (
      !user ||
      !session ||
      session.user.toString() !== userId ||
      user.status !== UserStatus.ACTIVE ||
      !user.isEmailVerified
    ) {
      socket.emit(SocketEvent.SESSION_REVOKED, {
        message: 'Your authentication session is no longer available',
      });

      socket.disconnect(true);

      return false;
    }

    socket.data.auth.role = user.role;

    return true;
  }

  private expireConnection(socket: AppSocket): void {
    socket.emit(SocketEvent.AUTH_EXPIRED, {
      message: 'Your access token has expired',
    });

    socket.disconnect(true);
  }
}