import { Schema, model } from 'mongoose';

import type { IPasswordResetToken } from '@/types/auth.types';

const passwordResetTokenSchema = new Schema<IPasswordResetToken>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    otpHash: {
      type: String,
      required: true,
      select: false,
    },
    attempts: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
    resetTokenHash: {
      type: String,
      default: null,
      select: false,
    },
    consumedAt: {
      type: Date,
      default: null,
    },
    lastSentAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    collection: 'password_reset_tokens',
    versionKey: false,
    toJSON: {
      transform: (_doc, ret) => {
        const {
          otpHash: _otpHash,
          resetTokenHash: _resetTokenHash,
          ...safeToken
        } = ret;

        return safeToken;
      },
    },
  },
);

passwordResetTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const PasswordResetTokenModel = model<IPasswordResetToken>(
  'PasswordResetToken',
  passwordResetTokenSchema,
);

export default PasswordResetTokenModel;