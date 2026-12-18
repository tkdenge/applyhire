import type { ICreateUser, IUpdateUser, UserDocument } from '@/types/auth.types';
import type { UserStatus } from '@/types/enum/user-status.enum';

export interface IAuthRepository {
  createUser(data: ICreateUser): Promise<UserDocument>;
  findUserById(userId: string): Promise<UserDocument | null>;
  findUserByEmail(email: string): Promise<UserDocument | null>;
  findUserByEmailWithPassword(email: string): Promise<UserDocument | null>;
  findUserByIdWithPassword(userId: string): Promise<UserDocument | null>;
  emailExists(email: string): Promise<boolean>;
  updateUser(userId: string, data: IUpdateUser): Promise<UserDocument | null>;
  updatePassword(userId: string, password: string): Promise<boolean>;
  verifyEmail(userId: string): Promise<boolean>;
  updateLastLogin(userId: string): Promise<boolean>;
  updateUserStatus(userId: string, status: UserStatus): Promise<boolean>;
}