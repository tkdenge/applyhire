import { Service } from 'typedi';
import mongoose, { isObjectIdOrHexString } from 'mongoose';

import AuthSessionModel from '@models/user/authSession.model';
import type { IAuthSessionRepository } from '@interfaces/auth/IAuthSessionRepository.interface';
import type { AuthSessionDocument, ICreateAuthSession, IRotateAuthSession } from '@/types/auth.types';

@Service()
export class AuthSessionRepository implements IAuthSessionRepository {
  public async createSession(data: ICreateAuthSession): Promise<AuthSessionDocument> {
    return AuthSessionModel.create({
      _id: data.id,
      user: data.userId,
      refreshTokenHash: data.refreshTokenHash,
      refreshTokenId: data.refreshTokenId,
      ipAddress: data.ipAddress,
      userAgent: data.userAgent,
      expiresAt: data.expiresAt,
      lastUsedAt: new Date(),
      revokedAt: null,
    });
  }

  public async findSessionById(sessionId: string): Promise<AuthSessionDocument | null> {
    if (!isObjectIdOrHexString(sessionId)) return null;

    return AuthSessionModel.findById(sessionId)
      .select('+refreshTokenHash +refreshTokenId')
      .exec();
  }

  public async findActiveSessionById(sessionId: string): Promise<AuthSessionDocument | null> {
    if (!isObjectIdOrHexString(sessionId)) return null;

    return AuthSessionModel.findOne({
      _id: sessionId,
      revokedAt: null,
      expiresAt: mongoose.trusted({ $gt: new Date() }),
    })
      .select('+refreshTokenHash +refreshTokenId')
      .exec();
  }

  public async rotateSession(data: IRotateAuthSession): Promise<boolean> {
    if (!isObjectIdOrHexString(data.sessionId) || !isObjectIdOrHexString(data.userId)) {
      return false;
    }

    const now = new Date();

    const result = await AuthSessionModel.updateOne(
      {
        _id: data.sessionId,
        user: data.userId,
        refreshTokenHash: data.currentTokenHash,
        refreshTokenId: data.currentTokenId,
        revokedAt: null,
        expiresAt: mongoose.trusted({ $gt: now }),
      },
      {
        $set: {
          refreshTokenHash: data.newTokenHash,
          refreshTokenId: data.newTokenId,
          expiresAt: data.expiresAt,
          lastUsedAt: now,
        },
      },
      { runValidators: true },
    ).exec();

    return result.modifiedCount === 1;
  }

  public async revokeSession(sessionId: string, userId: string): Promise<boolean> {
    if (!isObjectIdOrHexString(sessionId) || !isObjectIdOrHexString(userId)) return false;

    const result = await AuthSessionModel.updateOne(
      {
        _id: sessionId,
        user: userId,
        revokedAt: null,
      },
      {
        $set: {
          revokedAt: new Date(),
        },
      },
    ).exec();

    return result.modifiedCount === 1;
  }

  public async revokeAllUserSessions(userId: string): Promise<number> {
    if (!isObjectIdOrHexString(userId)) return 0;

    const result = await AuthSessionModel.updateMany(
      {
        user: userId,
        revokedAt: null,
      },
      {
        $set: {
          revokedAt: new Date(),
        },
      },
    ).exec();

    return result.modifiedCount;
  }
}