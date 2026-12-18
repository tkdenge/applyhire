import type { AccountSetupTokenDocument, ICreateAccountSetupToken } from '@/types/auth.types';

export interface IAccountSetupTokenRepository {
  createToken(data: ICreateAccountSetupToken): Promise<AccountSetupTokenDocument>;
  findTokenByUserId(userId: string): Promise<AccountSetupTokenDocument | null>;
  deleteTokenByUserId(userId: string): Promise<boolean>;
  incrementAttempts(tokenId: string, tokenHash: string): Promise<boolean>;
  consumeToken(tokenId: string, tokenHash: string): Promise<boolean>;
  replaceToken(data: ICreateAccountSetupToken): Promise<boolean>;
}