import { Token } from 'typedi';

import type { IServerToClientEvents } from '@/types/socket.types';

export interface ISocketService {
  initialize(): void;

  emitToUser<T extends keyof IServerToClientEvents>(
    userId: string,
    event: T,
    ...args: Parameters<IServerToClientEvents[T]>
  ): void;

  disconnectSession(sessionId: string): void;

  disconnectUser(userId: string): void;
}

export const SOCKET_SERVICE_TOKEN = new Token<ISocketService>('ISocketService');