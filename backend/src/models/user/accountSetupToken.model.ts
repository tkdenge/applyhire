import { Schema, model } from 'mongoose';

import type { IAccountSetupToken } from '@/types/auth.types';

const accountSetupTokenSchema = new Schema<IAccountSetupToken>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    tokenHash: {
      type: String,
      required: true,
      select: false,
    },
    attempts: {
      type: Number,
      default: 0,
      min: 0,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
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
    collection: 'account_setup_tokens',
    versionKey: false,
    toJSON: {
      transform: (_doc, ret) => {
        const { tokenHash: _tokenHash, ...safeToken } = ret;

        return safeToken;
      },
    },
  },
);

accountSetupTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const AccountSetupTokenModel = model<IAccountSetupToken>('AccountSetupToken', accountSetupTokenSchema);

export default AccountSetupTokenModel;