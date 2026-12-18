import { Types } from 'mongoose';
import { randomBytes } from 'node:crypto';

import { OTP_EXPIRY_MINUTES, OTP_MAX_ATTEMPTS, OTP_RESEND_COOLDOWN_SECONDS } from '@config';
import type { IAuthService } from '@interfaces/auth/IAuthService.interface';
import type { IAuthRepository } from '@interfaces/auth/IAuthRepository.interface';
import type { IAccountSetupTokenRepository } from '@interfaces/auth/IAccountSetupTokenRepository.interface';
import type { IAuthSessionRepository } from '@interfaces/auth/IAuthSessionRepository.interface';
import type { IPasswordResetRepository } from '@interfaces/auth/IPasswordResetRepository.interface';
import type { ISocketService } from '@interfaces/socket/ISocketService.interface';
import type { IEmailService } from '@interfaces/email/IEmailService.interface';
import type { IRegisterRequest, IRegisterResponse, IVerifyEmailRequest, IVerifyEmailResponse, IResendOTPRequest, IResendOTPResponse, ILoginRequest, ILoginResult, ILogoutResponse, ISessionMetadata, IUserResponse, IRefreshTokenPayload, UserDocument, IRefreshResult, IForgotPasswordRequest, IForgotPasswordResponse, IVerifyResetOTPRequest, IVerifyResetOTPResponse, IResetPasswordRequest, IResetPasswordResponse } from '@/types/auth.types';
import { ResponseCode } from '@/types/enum/code-enum';
import { UserStatus } from '@/types/enum/user-status.enum';
import { PasswordUtils } from '@utils/password.utils';
import { OTPUtils } from '@utils/otp.utils';
import { TokenUtils } from '@utils/token.utils';
import { logger } from '@utils/logger';

export class AuthService implements IAuthService {
  private readonly dummyPasswordHash = '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMEKJqN4sWmF4xYwJKi2rVzK4e';
  private readonly resetTokenExpirySeconds = 5 * 60;

  constructor(
    private readonly authRepository: IAuthRepository,
    private readonly accountSetupTokenRepository: IAccountSetupTokenRepository,
    private readonly emailService: IEmailService,
    private readonly authSessionRepository: IAuthSessionRepository,
    private readonly passwordResetRepository: IPasswordResetRepository,
    private readonly socketService: ISocketService,
  ) {}

  public async register(data: IRegisterRequest): Promise<IRegisterResponse> {
    const email = data.email.trim().toLowerCase();

    const existingUser = await this.authRepository.findUserByEmail(email);

    if (existingUser) {
      throw Object.assign(new Error('An account with this email already exists'), { statusCode: ResponseCode.CONFLICT });
    }

    const hashedPassword = await PasswordUtils.hashPassword(data.password);

    const challengeId = new Types.ObjectId();
    const { code, expiresAt } = OTPUtils.generateOTP();
    const tokenHash = OTPUtils.hashOTP(code, challengeId.toString());

    const user = await this.createUser({
      name: data.name,
      email,
      password: hashedPassword,
    });

    try {
      await this.accountSetupTokenRepository.createToken({
        id: challengeId,
        userId: user._id,
        tokenHash,
        expiresAt,
      });
    } catch (error: unknown) {
      logger.error('Unable to create account verification token');

      throw Object.assign(new Error('Account created, but verification setup failed. Please request a new verification code.', { cause: error }), { statusCode: ResponseCode.SERVICE_UNAVAILABLE });
    }

    let emailSent = false;

    try {
      await this.emailService.sendEmailVerification({
        email: user.email,
        name: user.name,
        code,
        expiresInMinutes: OTP_EXPIRY_MINUTES,
      });

      emailSent = true;
    } catch {
      logger.warn('Account created, but verification email could not be confirmed');
    }

    return {
      email: user.email,
      requiresVerification: true,
      emailSent,
    };
  }

  public async verifyEmail(data: IVerifyEmailRequest): Promise<IVerifyEmailResponse> {
    const email = data.email.trim().toLowerCase();

    const user = await this.authRepository.findUserByEmail(email);

    if (!user || user.status !== UserStatus.ACTIVE || user.isEmailVerified) {
      throw Object.assign(new Error('Invalid or expired verification code'), { statusCode: ResponseCode.BAD_REQUEST });
    }

    const token = await this.accountSetupTokenRepository.findTokenByUserId(user._id.toString());

    if (!token || token.consumedAt || OTPUtils.isExpired(token.expiresAt)) {
      throw Object.assign(new Error('Invalid or expired verification code'), { statusCode: ResponseCode.BAD_REQUEST });
    }

    if (token.attempts >= OTP_MAX_ATTEMPTS) {
      throw Object.assign(new Error('Maximum verification attempts reached. Please request a new code.'), { statusCode: ResponseCode.TOO_MANY_REQUESTS });
    }

    const tokenId = token._id.toString();
    const isValidOTP = OTPUtils.verifyOTP(data.code, tokenId, token.tokenHash);

    if (!isValidOTP) {
      await this.accountSetupTokenRepository.incrementAttempts(tokenId, token.tokenHash);

      throw Object.assign(new Error('Invalid or expired verification code'), { statusCode: ResponseCode.BAD_REQUEST });
    }

    const consumed = await this.accountSetupTokenRepository.consumeToken(tokenId, token.tokenHash);

    if (!consumed) {
      throw Object.assign(new Error('Invalid or expired verification code'), { statusCode: ResponseCode.BAD_REQUEST });
    }

    const verified = await this.authRepository.verifyEmail(user._id.toString());

    if (!verified) {
      const currentUser = await this.authRepository.findUserById(user._id.toString());

      if (!currentUser?.isEmailVerified) {
        throw Object.assign(new Error('Unable to verify email address. Please request a new code.'), { statusCode: ResponseCode.SERVICE_UNAVAILABLE });
      }
    }

    return {
      isEmailVerified: true,
    };
  }

  public async resendOTP(data: IResendOTPRequest): Promise<IResendOTPResponse> {
    const email = data.email.trim().toLowerCase();
    const response: IResendOTPResponse = { requested: true };

    const user = await this.authRepository.findUserByEmail(email);

    if (!user || user.isEmailVerified || user.status !== UserStatus.ACTIVE) {
      return response;
    }

    const existingToken = await this.accountSetupTokenRepository.findTokenByUserId(user._id.toString());

    if (existingToken) {
      const elapsedSeconds = (Date.now() - existingToken.lastSentAt.getTime()) / 1000;

      if (elapsedSeconds < OTP_RESEND_COOLDOWN_SECONDS) {
        return response;
      }
    }

    const challengeId = existingToken?._id ?? new Types.ObjectId();
    const { code, expiresAt } = OTPUtils.generateOTP();
    const tokenHash = OTPUtils.hashOTP(code, challengeId.toString());

    const replaced = await this.accountSetupTokenRepository.replaceToken({
      id: challengeId,
      userId: user._id,
      tokenHash,
      expiresAt,
    });

    if (!replaced) {
      return response;
    }

    const currentToken = await this.accountSetupTokenRepository.findTokenByUserId(user._id.toString());

    if (!currentToken || currentToken.tokenHash !== tokenHash || currentToken._id.toString() !== challengeId.toString()) {
      return response;
    }

    try {
      await this.emailService.sendEmailVerification({
        email: user.email,
        name: user.name,
        code,
        expiresInMinutes: OTP_EXPIRY_MINUTES,
      });
    } catch {
      logger.warn('Verification email resend could not be confirmed');
    }

    return response;
  }

  public async login(data: ILoginRequest, metadata: ISessionMetadata): Promise<ILoginResult> {
    const email = data.email.trim().toLowerCase();

    const user = await this.authRepository.findUserByEmailWithPassword(email);

    const isValidPassword = await PasswordUtils.comparePassword(
      data.password,
      user?.password ?? this.dummyPasswordHash,
    );

    if (!user || !isValidPassword) {
      throw Object.assign(new Error('Invalid email address or password'), { statusCode: ResponseCode.UNAUTHORIZED });
    }

    if (user.status !== UserStatus.ACTIVE) {
      throw Object.assign(new Error('Your account is currently unavailable'), { statusCode: ResponseCode.FORBIDDEN });
    }

    if (!user.isEmailVerified) {
      throw Object.assign(new Error('Please verify your email address before logging in'), { statusCode: ResponseCode.FORBIDDEN });
    }

    const userId = user._id.toString();
    const sessionId = new Types.ObjectId();

    const tokens = TokenUtils.generateAuthTokens(userId, user.role, sessionId.toString());

    const refreshPayload = TokenUtils.verifyRefreshToken(tokens.refreshToken);

    const loginUpdated = await this.authRepository.updateLastLogin(userId);

    if (!loginUpdated) {
      throw Object.assign(new Error('Unable to complete login'), { statusCode: ResponseCode.SERVICE_UNAVAILABLE });
    }

    const currentUser = await this.authRepository.findUserById(userId);

    if (!currentUser || currentUser.status !== UserStatus.ACTIVE || !currentUser.isEmailVerified) {
      throw Object.assign(new Error('Your account is currently unavailable'), { statusCode: ResponseCode.FORBIDDEN });
    }

    await this.authSessionRepository.createSession({
      id: sessionId,
      userId: user._id,
      refreshTokenHash: TokenUtils.hashToken(tokens.refreshToken),
      refreshTokenId: refreshPayload.jti,
      ipAddress: metadata.ipAddress,
      userAgent: metadata.userAgent,
      expiresAt: new Date(refreshPayload.exp * 1000),
    });

    return {
      user: this.mapUserResponse(currentUser),
      tokens,
    };
  }

  public async logout(refreshToken?: string): Promise<ILogoutResponse> {
    const response: ILogoutResponse = { loggedOut: true };

    if (!refreshToken) {
      return response;
    }

    let payload: IRefreshTokenPayload;

    try {
      payload = TokenUtils.verifyRefreshToken(refreshToken);
    } catch {
      return response;
    }

    await this.authSessionRepository.revokeSession(payload.sessionId, payload.sub);
    this.socketService.disconnectSession(payload.sessionId);

    return response;
  }

  public async refresh(refreshToken: string): Promise<IRefreshResult> {
    let payload: IRefreshTokenPayload;

    try {
      payload = TokenUtils.verifyRefreshToken(refreshToken);
    } catch {
      throw Object.assign(new Error('Invalid or expired session'), {
        statusCode: ResponseCode.UNAUTHORIZED,
      });
    }

    const session = await this.authSessionRepository.findActiveSessionById(payload.sessionId);

    if (!session || session.user.toString() !== payload.sub) {
      throw Object.assign(new Error('Invalid or expired session'), {
        statusCode: ResponseCode.UNAUTHORIZED,
      });
    }

    const currentTokenHash = TokenUtils.hashToken(refreshToken);

    if (
      session.refreshTokenId !== payload.jti ||
      session.refreshTokenHash !== currentTokenHash
    ) {
      await this.authSessionRepository.revokeSession(payload.sessionId, payload.sub);
      this.socketService.disconnectSession(payload.sessionId);

      logger.warn('Refresh token reuse detected. Authentication session revoked.');

      throw Object.assign(new Error('Invalid or expired session'), {
        statusCode: ResponseCode.UNAUTHORIZED,
      });
    }

    const user = await this.authRepository.findUserById(payload.sub);

    if (!user || user.status !== UserStatus.ACTIVE || !user.isEmailVerified) {
      await this.authSessionRepository.revokeSession(payload.sessionId, payload.sub);
      this.socketService.disconnectSession(payload.sessionId);

      throw Object.assign(new Error('Your account is currently unavailable'), {
        statusCode: ResponseCode.FORBIDDEN,
      });
    }

    const tokens = TokenUtils.generateAuthTokens(
      user._id.toString(),
      user.role,
      payload.sessionId,
    );

    const newRefreshPayload = TokenUtils.verifyRefreshToken(tokens.refreshToken);

    const rotated = await this.authSessionRepository.rotateSession({
      sessionId: payload.sessionId,
      userId: payload.sub,
      currentTokenHash,
      currentTokenId: payload.jti,
      newTokenHash: TokenUtils.hashToken(tokens.refreshToken),
      newTokenId: newRefreshPayload.jti,
      expiresAt: new Date(newRefreshPayload.exp * 1000),
    });

    if (!rotated) {
      await this.authSessionRepository.revokeSession(payload.sessionId, payload.sub);
      this.socketService.disconnectSession(payload.sessionId);

      logger.warn('Concurrent or reused refresh token detected. Authentication session revoked.');

      throw Object.assign(new Error('Invalid or expired session'), {
        statusCode: ResponseCode.UNAUTHORIZED,
      });
    }

    return { tokens };
  }

  public async forgotPassword(data: IForgotPasswordRequest): Promise<IForgotPasswordResponse> {
    const email = data.email.trim().toLowerCase();

    const response: IForgotPasswordResponse = {
      requested: true,
    };

    const user = await this.authRepository.findUserByEmail(email);

    if (!user || user.status !== UserStatus.ACTIVE || !user.isEmailVerified) {
      return response;
    }

    const { code, expiresAt } = OTPUtils.generateOTP();

    const otpHash = OTPUtils.hashOTP(code, `password-reset:${user._id.toString()}`);

    const created = await this.passwordResetRepository.createOrReplaceToken({
      userId: user._id,
      otpHash,
      expiresAt,
    });

    if (!created) {
      return response;
    }

    try {
      await this.emailService.sendPasswordReset({
        email: user.email,
        name: user.name,
        code,
        expiresInMinutes: OTP_EXPIRY_MINUTES,
      });
    } catch {
      logger.warn('Password reset email delivery could not be confirmed');
    }

    return response;
  }

  public async verifyResetOTP(data: IVerifyResetOTPRequest): Promise<IVerifyResetOTPResponse> {
    const email = data.email.trim().toLowerCase();

    const user = await this.authRepository.findUserByEmail(email);

    if (!user || user.status !== UserStatus.ACTIVE || !user.isEmailVerified) {
      throw Object.assign(new Error('Invalid or expired verification code'), { statusCode: ResponseCode.BAD_REQUEST });
    }

    const token = await this.passwordResetRepository.findTokenByUserId(user._id.toString());

    if (!token || token.verifiedAt || token.consumedAt || OTPUtils.isExpired(token.expiresAt)) {
      throw Object.assign(new Error('Invalid or expired verification code'), { statusCode: ResponseCode.BAD_REQUEST });
    }

    if (token.attempts >= OTP_MAX_ATTEMPTS) {
      throw Object.assign(new Error('Maximum verification attempts reached. Please request a new code.'), { statusCode: ResponseCode.TOO_MANY_REQUESTS });
    }

    const isValidOTP = OTPUtils.verifyOTP(
      data.code,
      `password-reset:${user._id.toString()}`,
      token.otpHash,
    );

    if (!isValidOTP) {
      await this.passwordResetRepository.incrementAttempts(token._id.toString(), token.otpHash);

      throw Object.assign(new Error('Invalid or expired verification code'), { statusCode: ResponseCode.BAD_REQUEST });
    }

    const resetToken = randomBytes(32).toString('hex');
    const resetTokenHash = TokenUtils.hashToken(resetToken);

    const expiresAt = new Date(Date.now() + this.resetTokenExpirySeconds * 1000);

    const authorized = await this.passwordResetRepository.authorizeReset({
      tokenId: token._id.toString(),
      otpHash: token.otpHash,
      resetTokenHash,
      expiresAt,
    });

    if (!authorized) {
      throw Object.assign(new Error('Invalid or expired verification code'), { statusCode: ResponseCode.BAD_REQUEST });
    }

    return {
      resetToken,
      expiresInSeconds: this.resetTokenExpirySeconds,
    };
  }

  public async resetPassword(data: IResetPasswordRequest): Promise<IResetPasswordResponse> {
    const email = data.email.trim().toLowerCase();

    const user = await this.authRepository.findUserByEmail(email);

    if (!user || user.status !== UserStatus.ACTIVE || !user.isEmailVerified) {
      throw Object.assign(new Error('Invalid or expired password reset token'), { statusCode: ResponseCode.BAD_REQUEST });
    }

    const token = await this.passwordResetRepository.findTokenByUserId(user._id.toString());

    const resetTokenHash = TokenUtils.hashToken(data.resetToken);

    if (
      !token ||
      !token.verifiedAt ||
      token.consumedAt ||
      OTPUtils.isExpired(token.expiresAt) ||
      token.resetTokenHash !== resetTokenHash
    ) {
      throw Object.assign(new Error('Invalid or expired password reset token'), { statusCode: ResponseCode.BAD_REQUEST });
    }

    const hashedPassword = await PasswordUtils.hashPassword(data.password);

    const completed = await this.passwordResetRepository.completeReset({
      userId: user._id.toString(),
      resetTokenHash,
      password: hashedPassword,
    });

    if (!completed) {
      throw Object.assign(new Error('Invalid or expired password reset token'), { statusCode: ResponseCode.BAD_REQUEST });
    }

    this.socketService.disconnectUser(user._id.toString());

    logger.info('Password reset completed successfully');

    return {
      passwordReset: true,
    };
  }

  private mapUserResponse(user: UserDocument): IUserResponse {
    return {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      isEmailVerified: user.isEmailVerified,
      emailVerifiedAt: user.emailVerifiedAt,
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  private async createUser(data: IRegisterRequest): Promise<UserDocument> {
    try {
      return await this.authRepository.createUser(data);
    } catch (error: unknown) {
      if (this.isDuplicateKeyError(error)) {
        throw Object.assign(new Error('An account with this email already exists'), { statusCode: ResponseCode.CONFLICT });
      }

      throw error;
    }
  }

  private isDuplicateKeyError(error: unknown): boolean {
    return typeof error === 'object' && error !== null && 'code' in error && error.code === 11000;
  }
}