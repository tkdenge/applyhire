import { Service } from 'typedi';
import mongoose, { isObjectIdOrHexString } from 'mongoose';

import { OTP_MAX_ATTEMPTS, OTP_RESEND_COOLDOWN_SECONDS } from '@config';
import PasswordResetTokenModel from '@models/user/passwordResetToken.model';
import AuthSessionModel from '@models/user/authSession.model';
import UserModel from '@models/user/user.model';
import type { IPasswordResetRepository } from '@interfaces/auth/IPasswordResetRepository.interface';
import type { PasswordResetTokenDocument, ICreatePasswordResetToken, IAuthorizePasswordReset, ICompletePasswordReset } from '@/types/auth.types';
import { UserStatus } from '@/types/enum/user-status.enum';

@Service()
export class PasswordResetRepository implements IPasswordResetRepository {
  public async createOrReplaceToken(data: ICreatePasswordResetToken): Promise<boolean> {
    const now = new Date();

    const cooldownThreshold = new Date(
      now.getTime() - OTP_RESEND_COOLDOWN_SECONDS * 1000,
    );

    try {
      const result = await PasswordResetTokenModel.updateOne(
        {
          user: data.userId,
          lastSentAt: mongoose.trusted({ $lte: cooldownThreshold }),
        },
        {
          $set: {
            otpHash: data.otpHash,
            attempts: 0,
            expiresAt: data.expiresAt,
            verifiedAt: null,
            resetTokenHash: null,
            consumedAt: null,
            lastSentAt: now,
          },
          $setOnInsert: {
            user: data.userId,
          },
        },
        {
          upsert: true,
          runValidators: true,
        },
      ).exec();

      return result.modifiedCount === 1 || result.upsertedCount === 1;
    } catch (error: unknown) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 11000
      ) {
        return false;
      }

      throw error;
    }
  }

  public async findTokenByUserId(userId: string): Promise<PasswordResetTokenDocument | null> {
    if (!isObjectIdOrHexString(userId)) return null;

    return PasswordResetTokenModel.findOne({ user: userId })
      .select('+otpHash +resetTokenHash')
      .exec();
  }

  public async incrementAttempts(tokenId: string, otpHash: string): Promise<boolean> {
    if (!isObjectIdOrHexString(tokenId)) return false;

    const result = await PasswordResetTokenModel.updateOne(
      {
        _id: tokenId,
        otpHash,
        verifiedAt: null,
        consumedAt: null,
        expiresAt: mongoose.trusted({ $gt: new Date() }),
        attempts: mongoose.trusted({ $lt: OTP_MAX_ATTEMPTS }),
      },
      {
        $inc: {
          attempts: 1,
        },
      },
    ).exec();

    return result.modifiedCount === 1;
  }

  public async authorizeReset(data: IAuthorizePasswordReset): Promise<boolean> {
    if (!isObjectIdOrHexString(data.tokenId)) return false;

    const result = await PasswordResetTokenModel.updateOne(
      {
        _id: data.tokenId,
        otpHash: data.otpHash,
        verifiedAt: null,
        consumedAt: null,
        expiresAt: mongoose.trusted({ $gt: new Date() }),
        attempts: mongoose.trusted({ $lt: OTP_MAX_ATTEMPTS }),
      },
      {
        $set: {
          verifiedAt: new Date(),
          resetTokenHash: data.resetTokenHash,
          expiresAt: data.expiresAt,
        },
      },
      {
        runValidators: true,
      },
    ).exec();

    return result.modifiedCount === 1;
  }

  public async completeReset(data: ICompletePasswordReset): Promise<boolean> {
    if (!isObjectIdOrHexString(data.userId)) return false;

    const session = await mongoose.startSession();

    try {
      return await session.withTransaction(async (): Promise<boolean> => {
        const now = new Date();

        const tokenResult = await PasswordResetTokenModel.updateOne(
          {
            user: data.userId,
            resetTokenHash: data.resetTokenHash,
            verifiedAt: mongoose.trusted({ $ne: null }),
            consumedAt: null,
            expiresAt: mongoose.trusted({ $gt: now }),
          },
          {
            $set: {
              consumedAt: now,
              resetTokenHash: null,
            },
          },
          { session },
        ).exec();

        if (tokenResult.modifiedCount !== 1) {
          return false;
        }

        const userResult = await UserModel.updateOne(
          {
            _id: data.userId,
            status: UserStatus.ACTIVE,
            isEmailVerified: true,
          },
          {
            $set: {
              password: data.password,
            },
          },
          {
            session,
            runValidators: true,
          },
        ).exec();

        if (userResult.matchedCount !== 1) {
          throw new Error('Unable to update account password');
        }

        await AuthSessionModel.updateMany(
          {
            user: data.userId,
            revokedAt: null,
          },
          {
            $set: {
              revokedAt: now,
            },
          },
          { session },
        ).exec();

        return true;
      });
    } finally {
      await session.endSession();
    }
  }
}