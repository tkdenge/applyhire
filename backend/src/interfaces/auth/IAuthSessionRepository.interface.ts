import type { AuthSessionDocument, ICreateAuthSession, IRotateAuthSession } from '@/types/auth.types';

export interface IAuthSessionRepository {
  createSession(data: ICreateAuthSession): Promise<AuthSessionDocument>;
  findSessionById(sessionId: string): Promise<AuthSessionDocument | null>;
  findActiveSessionById(sessionId: string): Promise<AuthSessionDocument | null>;
  rotateSession(data: IRotateAuthSession): Promise<boolean>;
  revokeSession(sessionId: string, userId: string): Promise<boolean>;
  revokeAllUserSessions(userId: string): Promise<number>;
}