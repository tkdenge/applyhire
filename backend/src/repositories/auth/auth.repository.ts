import { Service } from 'typedi';
import { isObjectIdOrHexString } from 'mongoose';

import UserModel from '@models/user/user.model';
import type { IAuthRepository } from '@interfaces/auth/IAuthRepository.interface';
import type { ICreateUser, IUpdateUser, UserDocument } from '@/types/auth.types';
import type { UserStatus } from '@/types/enum/user-status.enum';

@Service()
export class AuthRepository implements IAuthRepository {
  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  public async createUser(data: ICreateUser): Promise<UserDocument> {
    return UserModel.create({
      name: data.name,
      email: this.normalizeEmail(data.email),
      password: data.password,
    });
  }

  public async findUserById(userId: string): Promise<UserDocument | null> {
    if (!isObjectIdOrHexString(userId)) return null;

    return UserModel.findById(userId).exec();
  }

  public async findUserByEmail(email: string): Promise<UserDocument | null> {
    return UserModel.findOne({ email: this.normalizeEmail(email) }).exec();
  }

  public async findUserByEmailWithPassword(email: string): Promise<UserDocument | null> {
    return UserModel.findOne({ email: this.normalizeEmail(email) }).select('+password').exec();
  }

  public async findUserByIdWithPassword(userId: string): Promise<UserDocument | null> {
    if (!isObjectIdOrHexString(userId)) return null;

    return UserModel.findById(userId).select('+password').exec();
  }

  public async emailExists(email: string): Promise<boolean> {
    const user = await UserModel.exists({ email: this.normalizeEmail(email) }).exec();

    return user !== null;
  }

  public async updateUser(userId: string, data: IUpdateUser): Promise<UserDocument | null> {
    if (!isObjectIdOrHexString(userId)) return null;

    if (data.name === undefined) return this.findUserById(userId);

    return UserModel.findByIdAndUpdate(userId, { $set: { name: data.name } }, { returnDocument: 'after', runValidators: true }).exec();
  }

  public async updatePassword(userId: string, password: string): Promise<boolean> {
    if (!isObjectIdOrHexString(userId)) return false;

    const result = await UserModel.updateOne({ _id: userId }, { $set: { password } }, { runValidators: true }).exec();

    return result.matchedCount === 1;
  }

  public async verifyEmail(userId: string): Promise<boolean> {
    if (!isObjectIdOrHexString(userId)) return false;

    const result = await UserModel.updateOne({ _id: userId, isEmailVerified: false }, { $set: { isEmailVerified: true, emailVerifiedAt: new Date() } }, { runValidators: true }).exec();

    return result.modifiedCount === 1;
  }

  public async updateLastLogin(userId: string): Promise<boolean> {
    if (!isObjectIdOrHexString(userId)) return false;

    const result = await UserModel.updateOne({ _id: userId }, { $set: { lastLoginAt: new Date() } }).exec();

    return result.matchedCount === 1;
  }

  public async updateUserStatus(userId: string, status: UserStatus): Promise<boolean> {
    if (!isObjectIdOrHexString(userId)) return false;

    const result = await UserModel.updateOne({ _id: userId }, { $set: { status } }, { runValidators: true }).exec();

    return result.matchedCount === 1;
  }
}