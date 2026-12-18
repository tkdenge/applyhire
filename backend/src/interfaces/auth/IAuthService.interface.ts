import { Token } from 'typedi';

import type { IRegisterRequest, IRegisterResponse, IVerifyEmailRequest, IVerifyEmailResponse, IResendOTPRequest, IResendOTPResponse, ILoginRequest, ILoginResult, ILogoutResponse, ISessionMetadata, IRefreshResult, IForgotPasswordRequest, IForgotPasswordResponse, IVerifyResetOTPRequest, IVerifyResetOTPResponse, IResetPasswordRequest, IResetPasswordResponse } from '@/types/auth.types';

export interface IAuthService {
  register(data: IRegisterRequest): Promise<IRegisterResponse>;
  verifyEmail(data: IVerifyEmailRequest): Promise<IVerifyEmailResponse>;
  resendOTP(data: IResendOTPRequest): Promise<IResendOTPResponse>;
  login(data: ILoginRequest, metadata: ISessionMetadata): Promise<ILoginResult>;
  logout(refreshToken?: string): Promise<ILogoutResponse>;
  refresh(refreshToken: string): Promise<IRefreshResult>;
  forgotPassword(data: IForgotPasswordRequest): Promise<IForgotPasswordResponse>;
  verifyResetOTP(data: IVerifyResetOTPRequest): Promise<IVerifyResetOTPResponse>;
  resetPassword(data: IResetPasswordRequest): Promise<IResetPasswordResponse>;
}

export const AUTH_SERVICE_TOKEN = new Token<IAuthService>('IAuthService');