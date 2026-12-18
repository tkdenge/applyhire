import type { PasswordResetTokenDocument, ICreatePasswordResetToken, IAuthorizePasswordReset, ICompletePasswordReset } from '@/types/auth.types';

export interface IPasswordResetRepository {
  createOrReplaceToken(data: ICreatePasswordResetToken): Promise<boolean>;
  findTokenByUserId(userId: string): Promise<PasswordResetTokenDocument | null>;
  incrementAttempts(tokenId: string, otpHash: string): Promise<boolean>;
  authorizeReset(data: IAuthorizePasswordReset): Promise<boolean>;
  completeReset(data: ICompletePasswordReset): Promise<boolean>;
}