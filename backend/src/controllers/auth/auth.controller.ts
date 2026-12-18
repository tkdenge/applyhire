import { Container } from 'typedi';
import type { Request, Response, NextFunction } from 'express';

import { AUTH_SERVICE_TOKEN, type IAuthService } from '@interfaces/auth/IAuthService.interface';
import { registerSchema, verifyEmailSchema, resendOTPSchema, loginSchema, forgotPasswordSchema, verifyResetOTPSchema, resetPasswordSchema } from '@validators/auth/auth.validator';
import { ResponseCode } from '@/types/enum/code-enum';
import { CookieUtils } from '@utils/cookie.utils';
import Utility from '@utils/index.utils';

export class AuthController {
  private get auth(): IAuthService {
    return Container.get(AUTH_SERVICE_TOKEN);
  }

  public register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = registerSchema.parse(req.body);

      const result = await this.auth.register(data);

      const message = result.emailSent
        ? 'Account created successfully. Please verify your email address.'
        : 'Account created successfully. Please request a new verification code.';

      Utility.handleSuccess(res, message, result, ResponseCode.CREATED);
    } catch (error: unknown) {
      next(error);
    }
  };

  public verifyEmail = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = verifyEmailSchema.parse(req.body);

      const result = await this.auth.verifyEmail(data);

      Utility.handleSuccess(res, 'Email address verified successfully. You can now log in.', result, ResponseCode.SUCCESS);
    } catch (error: unknown) {
      next(error);
    }
  };

  public resendOTP = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = resendOTPSchema.parse(req.body);

      const result = await this.auth.resendOTP(data);

      Utility.handleSuccess(res, 'If your account requires verification, a new code will be sent when eligible.', result, ResponseCode.SUCCESS);
    } catch (error: unknown) {
      next(error);
    }
  };

  public login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = loginSchema.parse(req.body);

      const result = await this.auth.login(data, {
        ipAddress: req.ip?.slice(0, 128) ?? null,
        userAgent: req.get('user-agent')?.slice(0, 1024) ?? null,
      });

      CookieUtils.setAuthCookies(res, result.tokens);

      res.setHeader('Cache-Control', 'no-store');

      Utility.handleSuccess(res, 'Login successful', { user: result.user }, ResponseCode.SUCCESS);
    } catch (error: unknown) {
      next(error);
    }
  };

  public logout = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const refreshToken = this.getRefreshToken(req);

      const result = await this.auth.logout(refreshToken);

      CookieUtils.clearAuthCookies(res);

      res.setHeader('Cache-Control', 'no-store');

      Utility.handleSuccess(res, 'Logout successful', result, ResponseCode.SUCCESS);
    } catch (error: unknown) {
      next(error);
    }
  };

  public refresh = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      res.setHeader('Cache-Control', 'no-store');

      const refreshToken = this.getRefreshToken(req);

      if (!refreshToken) {
        CookieUtils.clearAuthCookies(res);

        Utility.handleError(res, 'Invalid or expired session', ResponseCode.UNAUTHORIZED);

        return;
      }

      try {
        const result = await this.auth.refresh(refreshToken);

        CookieUtils.setAuthCookies(res, result.tokens);

        Utility.handleSuccess(res, 'Session refreshed successfully', { refreshed: true }, ResponseCode.SUCCESS);
      } catch (error: unknown) {
        if (
          error instanceof Error &&
          'statusCode' in error &&
          (
            error.statusCode === ResponseCode.UNAUTHORIZED ||
            error.statusCode === ResponseCode.FORBIDDEN
          )
        ) {
          CookieUtils.clearAuthCookies(res);
        }

        throw error;
      }
    } catch (error: unknown) {
      next(error);
    }
  };

  public forgotPassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      res.setHeader('Cache-Control', 'no-store');

      const data = forgotPasswordSchema.parse(req.body);

      const result = await this.auth.forgotPassword(data);

      Utility.handleSuccess(res, 'If your account is eligible, a password reset code will be sent.', result, ResponseCode.SUCCESS);
    } catch (error: unknown) {
      next(error);
    }
  };

  public verifyResetOTP = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      res.setHeader('Cache-Control', 'no-store');

      const data = verifyResetOTPSchema.parse(req.body);

      const result = await this.auth.verifyResetOTP(data);

      Utility.handleSuccess(res, 'Password reset code verified successfully', result, ResponseCode.SUCCESS);
    } catch (error: unknown) {
      next(error);
    }
  };

  public resetPassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      res.setHeader('Cache-Control', 'no-store');

      const data = resetPasswordSchema.parse(req.body);

      const result = await this.auth.resetPassword(data);

      CookieUtils.clearAuthCookies(res);

      Utility.handleSuccess(res, 'Password reset successfully. Please log in with your new password.', result, ResponseCode.SUCCESS);
    } catch (error: unknown) {
      next(error);
    }
  };

  public getCurrentUser = (req: Request, res: Response, next: NextFunction): void => {
    try {
      res.setHeader('Cache-Control', 'no-store');

      if (!req.auth) {
        Utility.handleError(res, 'Authentication required', ResponseCode.UNAUTHORIZED);
        return;
      }

      Utility.handleSuccess(
        res,
        'Authenticated user retrieved successfully',
        { user: req.auth.user },
        ResponseCode.SUCCESS,
      );
    } catch (error: unknown) {
      next(error);
    }
  };

  private getRefreshToken(req: Request): string | undefined {
    const cookie: unknown = req.cookies?.[CookieUtils.REFRESH_TOKEN_COOKIE];

    return typeof cookie === 'string' ? cookie : undefined;
  }
}