import { Schema, model } from 'mongoose';
import type { IUser } from '@/types/auth.types';
import { UserRole } from '@/types/enum/user-role.enum';
import { UserStatus } from '@/types/enum/user-status.enum';

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    password: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: Object.values(UserRole),
      default: UserRole.USER,
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(UserStatus),
      default: UserStatus.ACTIVE,
      required: true,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
      required: true,
    },
    emailVerifiedAt: {
      type: Date,
      default: null,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'users',
    versionKey: false,
    toJSON: {
      transform: (_doc, ret) => {
        const { password: _password, ...safeUser } = ret;
        return safeUser;
      },
    },
  },
);

const UserModel = model<IUser>('User', userSchema);

export default UserModel;