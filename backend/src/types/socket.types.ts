import type { Server, Socket } from 'socket.io';

import type { UserRole } from '@/types/enum/user-role.enum';
import { SocketEvent } from '@/types/enum/socket-event.enum';

export interface ISocketAuth {
  userId: string;
  sessionId: string;
  role: UserRole;
  expiresAt: number;
}

export interface ISocketData {
  auth: ISocketAuth;
}

export interface ISocketConnected {
  userId: string;
  connectedAt: string;
}

export interface ISocketAuthError {
  message: string;
}

export interface ISocketResourceEvent {
  id: string;
  timestamp: string;
}

export interface ISocketDashboardEvent {
  timestamp: string;
}

export interface IClientToServerEvents {
  'socket:ping': (callback: (timestamp: string) => void) => void;
}

export interface IServerToClientEvents {
  [SocketEvent.CONNECTED]: (data: ISocketConnected) => void;
  [SocketEvent.AUTH_EXPIRED]: (data: ISocketAuthError) => void;
  [SocketEvent.SESSION_REVOKED]: (data: ISocketAuthError) => void;
  [SocketEvent.APPLICATION_CREATED]: (data: ISocketResourceEvent) => void;
  [SocketEvent.APPLICATION_UPDATED]: (data: ISocketResourceEvent) => void;
  [SocketEvent.APPLICATION_DELETED]: (data: ISocketResourceEvent) => void;
  [SocketEvent.NOTIFICATION_CREATED]: (data: ISocketResourceEvent) => void;
  [SocketEvent.INTERVIEW_CREATED]: (data: ISocketResourceEvent) => void;
  [SocketEvent.INTERVIEW_UPDATED]: (data: ISocketResourceEvent) => void;
  [SocketEvent.DASHBOARD_UPDATED]: (data: ISocketDashboardEvent) => void;
}

export type IInterServerEvents = Record<never, never>;

export type AppSocket = Socket<
  IClientToServerEvents,
  IServerToClientEvents,
  IInterServerEvents,
  ISocketData
>;

export type AppSocketServer = Server<
  IClientToServerEvents,
  IServerToClientEvents,
  IInterServerEvents,
  ISocketData
>;