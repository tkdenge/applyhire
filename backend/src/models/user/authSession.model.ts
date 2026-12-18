import { Schema, model } from 'mongoose';

import type { IAuthSession } from '@/types/auth.types';

const authSessionSchema = new Schema<IAuthSession>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    refreshTokenHash: {
      type: String,
      required: true,
      select: false,
    },
    refreshTokenId: {
      type: String,
      required: true,
      select: false,
    },
    ipAddress: {
      type: String,
      default: null,
      maxlength: 128,
    },
    userAgent: {
      type: String,
      default: null,
      maxlength: 1024,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    lastUsedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    revokedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'auth_sessions',
    versionKey: false,
    toJSON: {
      transform: (_doc, ret) => {
        const {
          refreshTokenHash: _refreshTokenHash,
          refreshTokenId: _refreshTokenId,
          ...safeSession
        } = ret;

        return safeSession;
      },
    },
  },
);

authSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
authSessionSchema.index({ user: 1, revokedAt: 1 });

const AuthSessionModel = model<IAuthSession>('AuthSession', authSessionSchema);

export default AuthSessionModel;