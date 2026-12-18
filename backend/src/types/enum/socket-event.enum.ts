export enum SocketEvent {
  CONNECTED = 'socket:connected',
  AUTH_EXPIRED = 'auth:expired',
  SESSION_REVOKED = 'auth:session-revoked',
  APPLICATION_CREATED = 'application:created',
  APPLICATION_UPDATED = 'application:updated',
  APPLICATION_DELETED = 'application:deleted',
  NOTIFICATION_CREATED = 'notification:created',
  INTERVIEW_CREATED = 'interview:created',
  INTERVIEW_UPDATED = 'interview:updated',
  DASHBOARD_UPDATED = 'dashboard:updated',
}