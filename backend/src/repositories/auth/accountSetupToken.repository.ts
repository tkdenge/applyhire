import { Service } from 'typedi';
import mongoose, { isObjectIdOrHexString } from 'mongoose';

import { OTP_MAX_ATTEMPTS, OTP_RESEND_COOLDOWN_SECONDS } from '@config';
import AccountSetupTokenModel from '@models/user/accountSetupToken.model';
import type { IAccountSetupTokenRepository } from '@interfaces/auth/IAccountSetupTokenRepository.interface';
import type { AccountSetupTokenDocument, ICreateAccountSetupToken } from '@/types/auth.types';

@Service()
export class AccountSetupTokenRepository implements IAccountSetupTokenRepository {
  public async createToken(data: ICreateAccountSetupToken): Promise<AccountSetupTokenDocument> {
    return AccountSetupTokenModel.create({
      _id: data.id,
      user: data.userId,
      tokenHash: data.tokenHash,
      expiresAt: data.expiresAt,
      attempts: 0,
      consumedAt: null,
      lastSentAt: new Date(),
    });
  }

  public async findTokenByUserId(userId: string): Promise<AccountSetupTokenDocument | null> {
    if (!isObjectIdOrHexString(userId)) return null;

    return AccountSetupTokenModel.findOne({ user: userId }).select('+tokenHash').exec();
  }

  public async deleteTokenByUserId(userId: string): Promise<boolean> {
    if (!isObjectIdOrHexString(userId)) return false;

    const result = await AccountSetupTokenModel.deleteOne({ user: userId }).exec();

    return result.deletedCount === 1;
  }

  public async incrementAttempts(tokenId: string, tokenHash: string): Promise<boolean> {
    if (!isObjectIdOrHexString(tokenId)) return false;

    const result = await AccountSetupTokenModel.updateOne(
      {
        _id: tokenId,
        tokenHash,
        consumedAt: null,
        expiresAt: mongoose.trusted({ $gt: new Date() }),
        attempts: mongoose.trusted({ $lt: OTP_MAX_ATTEMPTS }),
      },
      { $inc: { attempts: 1 } },
    ).exec();

    return result.modifiedCount === 1;
  }

  public async consumeToken(tokenId: string, tokenHash: string): Promise<boolean> {
    if (!isObjectIdOrHexString(tokenId)) return false;

    const result = await AccountSetupTokenModel.updateOne(
      {
        _id: tokenId,
        tokenHash,
        consumedAt: null,
        expiresAt: mongoose.trusted({ $gt: new Date() }),
        attempts: mongoose.trusted({ $lt: OTP_MAX_ATTEMPTS }),
      },
      { $set: { consumedAt: new Date() } },
    ).exec();

    return result.modifiedCount === 1;
  }

  public async replaceToken(data: ICreateAccountSetupToken): Promise<boolean> {
    const now = new Date();
    const cooldownThreshold = new Date(now.getTime() - OTP_RESEND_COOLDOWN_SECONDS * 1000);

    try {
      const result = await AccountSetupTokenModel.updateOne(
        {
          user: data.userId,
          lastSentAt: mongoose.trusted({ $lte: cooldownThreshold }),
        },
        {
          $set: {
            tokenHash: data.tokenHash,
            expiresAt: data.expiresAt,
            attempts: 0,
            consumedAt: null,
            lastSentAt: now,
          },
          $setOnInsert: {
            _id: data.id,
            user: data.userId,
          },
        },
        { upsert: true, runValidators: true },
      ).exec();

      return result.modifiedCount === 1 || result.upsertedCount === 1;
    } catch (error: unknown) {
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === 11000) {
        return false;
      }

      throw error;
    }
  }
}