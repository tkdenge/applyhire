import type { HydratedDocument, Types } from 'mongoose';
import type { UserRole } from '@/types/enum/user-role.enum';
import type { UserStatus } from '@/types/enum/user-status.enum';

export interface IUser {
  _id: Types.ObjectId;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  status: UserStatus;
  isEmailVerified: boolean;
  emailVerifiedAt: Date | null;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface IUserResponse {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  isEmailVerified: boolean;
  emailVerifiedAt: Date | null;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICreateUser {
  name: string;
  email: string;
  password: string;
}

export interface IUpdateUser {
  name?: string;
}

export interface IRegisterRequest {
  name: string;
  email: string;
  password: string;
}

export interface IRegisterResponse {
  email: string;
  requiresVerification: boolean;
  emailSent: boolean;
}

export interface IVerifyEmailRequest {
  email: string;
  code: string;
}

export interface IVerifyEmailResponse {
  isEmailVerified: boolean;
}

export interface IResendOTPRequest {
  email: string;
}

export interface IResendOTPResponse {
  requested: boolean;
}

export interface ILoginRequest {
  email: string;
  password: string;
}

export interface ILoginResponse {
  user: IUserResponse;
}

export interface ILoginResult extends ILoginResponse {
  tokens: IAuthTokens;
}

export interface ILogoutResponse {
  loggedOut: boolean;
}

export interface ISessionMetadata {
  ipAddress: string | null;
  userAgent: string | null;
}

export interface IAccessTokenPayload {
  sub: string;
  role: UserRole;
  sessionId: string;
  type: 'access';
  iat: number;
  exp: number;
}

export interface IRefreshTokenPayload {
  sub: string;
  sessionId: string;
  jti: string;
  type: 'refresh';
  iat: number;
  exp: number;
}

export interface IAuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface IGeneratedOTP {
  code: string;
  expiresAt: Date;
}

export interface IAccountSetupToken {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  tokenHash: string;
  attempts: number;
  expiresAt: Date;
  consumedAt: Date | null;
  lastSentAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICreateAccountSetupToken {
  id: Types.ObjectId;
  userId: Types.ObjectId;
  tokenHash: string;
  expiresAt: Date;
}

export interface IAuthSession {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  refreshTokenHash: string;
  refreshTokenId: string;
  ipAddress: string | null;
  userAgent: string | null;
  expiresAt: Date;
  lastUsedAt: Date;
  revokedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICreateAuthSession extends ISessionMetadata {
  id: Types.ObjectId;
  userId: Types.ObjectId;
  refreshTokenHash: string;
  refreshTokenId: string;
  expiresAt: Date;
}

export interface IRefreshResult {
  tokens: IAuthTokens;
}

export interface IRefreshResponse {
  refreshed: boolean;
}

export interface IRotateAuthSession {
  sessionId: string;
  userId: string;
  currentTokenHash: string;
  currentTokenId: string;
  newTokenHash: string;
  newTokenId: string;
  expiresAt: Date;
}

export interface IAuthenticatedUser {
  userId: string;
  sessionId: string;
  role: UserRole;
  user: IUserResponse;
}

export interface ICurrentUserResponse {
  user: IUserResponse;
}

export interface IForgotPasswordRequest {
  email: string;
}

export interface IForgotPasswordResponse {
  requested: boolean;
}

export interface IVerifyResetOTPRequest {
  email: string;
  code: string;
}

export interface IVerifyResetOTPResponse {
  resetToken: string;
  expiresInSeconds: number;
}

export interface IResetPasswordRequest {
  email: string;
  resetToken: string;
  password: string;
}

export interface IResetPasswordResponse {
  passwordReset: boolean;
}

export interface IPasswordResetToken {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  otpHash: string;
  attempts: number;
  expiresAt: Date;
  verifiedAt: Date | null;
  resetTokenHash: string | null;
  consumedAt: Date | null;
  lastSentAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICreatePasswordResetToken {
  userId: Types.ObjectId;
  otpHash: string;
  expiresAt: Date;
}

export interface IAuthorizePasswordReset {
  tokenId: string;
  otpHash: string;
  resetTokenHash: string;
  expiresAt: Date;
}

export interface ICompletePasswordReset {
  userId: string;
  resetTokenHash: string;
  password: string;
}

export type PasswordResetTokenDocument = HydratedDocument<IPasswordResetToken>;

export type UserDocument = HydratedDocument<IUser>;

export type AccountSetupTokenDocument = HydratedDocument<IAccountSetupToken>;

export type AuthSessionDocument = HydratedDocument<IAuthSession>;