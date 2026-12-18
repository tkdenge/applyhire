import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import type { ZodType } from 'zod';

import { AuthController } from '@controllers/auth/auth.controller';
import { AuthMiddleware } from '@middlewares/AuthMiddleware';
import type { Routes } from '@/types/routes.interface';
import { ResponseCode } from '@/types/enum/code-enum';
import { registerSchema, registerResponseSchema, verifyEmailSchema, verifyEmailResponseSchema, resendOTPSchema, resendOTPResponseSchema, loginSchema, loginResponseSchema, logoutResponseSchema, refreshResponseSchema, currentUserResponseSchema, forgotPasswordSchema, forgotPasswordResponseSchema, verifyResetOTPSchema, verifyResetOTPResponseSchema, resetPasswordSchema, resetPasswordResponseSchema, authErrorResponseSchema } from '@validators/auth/auth.validator';
import { registry } from '@lib/openapi';
import Utility from '@utils/index.utils';

export class AuthRoute implements Routes {
  public path = '/auth';
  public router = Router();

  private readonly authController = new AuthController();

  private readonly registrationLimiter = this.createRateLimiter(
    5,
    'Too many registration attempts. Please try again later.',
  );

  private readonly verificationLimiter = this.createRateLimiter(
    15,
    'Too many verification requests. Please try again later.',
  );

  private readonly resendOTPLimiter = this.createRateLimiter(
    5,
    'Too many verification code requests. Please try again later.',
  );

  private readonly loginLimiter = this.createRateLimiter(
    10,
    'Too many login attempts. Please try again later.',
  );

  private readonly refreshLimiter = this.createRateLimiter(
    30,
    'Too many session refresh requests. Please try again later.',
  );

  private readonly forgotPasswordLimiter = this.createRateLimiter(
    5,
    'Too many password recovery requests. Please try again later.',
  );

  private readonly verifyResetOTPLimiter = this.createRateLimiter(
    15,
    'Too many verification attempts. Please try again later.',
  );

  private readonly resetPasswordLimiter = this.createRateLimiter(
    5,
    'Too many password reset attempts. Please try again later.',
  );

  constructor() {
    this.initializeRoutes();
    this.initializeSwagger();
  }

  private createRateLimiter(limit: number, message: string) {
    return rateLimit({
      windowMs: 15 * 60 * 1000,
      limit,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      handler: (_req, res) => {
        Utility.handleError(res, message, ResponseCode.TOO_MANY_REQUESTS);
      },
    });
  }

  private initializeRoutes(): void {
    this.router.post(`${this.path}/register`, this.registrationLimiter, this.authController.register);
    this.router.post(`${this.path}/verify-email`, this.verificationLimiter, this.authController.verifyEmail);
    this.router.post(`${this.path}/resend-otp`, this.resendOTPLimiter, this.authController.resendOTP);
    this.router.post(`${this.path}/login`, this.loginLimiter, this.authController.login);
    this.router.post(`${this.path}/logout`, this.authController.logout);
    this.router.post(`${this.path}/refresh`, this.refreshLimiter, this.authController.refresh);

    this.router.post(`${this.path}/forgot-password`, this.forgotPasswordLimiter, this.authController.forgotPassword);
    this.router.post(`${this.path}/verify-reset-otp`, this.verifyResetOTPLimiter, this.authController.verifyResetOTP);
    this.router.post(`${this.path}/reset-password`, this.resetPasswordLimiter, this.authController.resetPassword);

    this.router.get(`${this.path}/me`, AuthMiddleware.authenticate, this.authController.getCurrentUser);
  }

  private createSwaggerResponse(description: string, schema: ZodType = authErrorResponseSchema) {
    return {
      description,
      content: {
        'application/json': { schema },
      },
    };
  }

  private createSwaggerRequest(schema: ZodType) {
    return {
      body: {
        required: true,
        content: {
          'application/json': { schema },
        },
      },
    };
  }

  private initializeSwagger(): void {
    registry.registerPath({
      method: 'post',
      path: `${this.path}/register`,
      tags: ['Authentication'],
      summary: 'Register a new account',
      description: 'Creates an unverified user account and attempts to send an email verification code.',
      request: this.createSwaggerRequest(registerSchema),
      responses: {
        201: this.createSwaggerResponse('Account created successfully', registerResponseSchema),
        403: this.createSwaggerResponse('Request origin rejected'),
        409: this.createSwaggerResponse('Account already exists'),
        422: this.createSwaggerResponse('Validation failed'),
        429: this.createSwaggerResponse('Too many registration attempts'),
        500: this.createSwaggerResponse('Internal server error'),
        503: this.createSwaggerResponse('Verification setup unavailable'),
      },
    });

    registry.registerPath({
      method: 'post',
      path: `${this.path}/verify-email`,
      tags: ['Authentication'],
      summary: 'Verify email address',
      description: 'Verifies an account using a valid six-digit verification code.',
      request: this.createSwaggerRequest(verifyEmailSchema),
      responses: {
        200: this.createSwaggerResponse('Email verified successfully', verifyEmailResponseSchema),
        400: this.createSwaggerResponse('Invalid or expired verification code'),
        403: this.createSwaggerResponse('Request origin rejected'),
        422: this.createSwaggerResponse('Validation failed'),
        429: this.createSwaggerResponse('Maximum attempts or rate limit reached'),
        500: this.createSwaggerResponse('Internal server error'),
        503: this.createSwaggerResponse('Verification temporarily unavailable'),
      },
    });

    registry.registerPath({
      method: 'post',
      path: `${this.path}/resend-otp`,
      tags: ['Authentication'],
      summary: 'Resend email verification code',
      description: 'Requests a new verification code for an eligible account.',
      request: this.createSwaggerRequest(resendOTPSchema),
      responses: {
        200: this.createSwaggerResponse('Verification code request processed', resendOTPResponseSchema),
        403: this.createSwaggerResponse('Request origin rejected'),
        422: this.createSwaggerResponse('Validation failed'),
        429: this.createSwaggerResponse('Too many verification code requests'),
        500: this.createSwaggerResponse('Internal server error'),
      },
    });

    registry.registerPath({
      method: 'post',
      path: `${this.path}/login`,
      tags: ['Authentication'],
      summary: 'Log in to an account',
      description: 'Authenticates a verified user, creates an authentication session and sets HTTP-only authentication cookies.',
      request: this.createSwaggerRequest(loginSchema),
      responses: {
        200: this.createSwaggerResponse('Login successful', loginResponseSchema),
        401: this.createSwaggerResponse('Invalid email address or password'),
        403: this.createSwaggerResponse('Account unavailable, email unverified or origin rejected'),
        422: this.createSwaggerResponse('Validation failed'),
        429: this.createSwaggerResponse('Too many login attempts'),
        500: this.createSwaggerResponse('Internal server error'),
        503: this.createSwaggerResponse('Login temporarily unavailable'),
      },
    });

    registry.registerPath({
      method: 'post',
      path: `${this.path}/logout`,
      tags: ['Authentication'],
      summary: 'Log out of the current session',
      description: 'Revokes the current session when a valid refresh cookie is supplied and clears authentication cookies.',
      responses: {
        200: this.createSwaggerResponse('Logout successful', logoutResponseSchema),
        403: this.createSwaggerResponse('Request origin rejected'),
        429: this.createSwaggerResponse('Too many requests'),
        500: this.createSwaggerResponse('Internal server error'),
      },
    });

    registry.registerPath({
      method: 'post',
      path: `${this.path}/refresh`,
      tags: ['Authentication'],
      summary: 'Refresh authentication session',
      description: 'Validates the HTTP-only refresh cookie, rotates the refresh token and issues new authentication cookies.',
      responses: {
        200: this.createSwaggerResponse('Session refreshed successfully', refreshResponseSchema),
        401: this.createSwaggerResponse('Invalid, expired or revoked session'),
        403: this.createSwaggerResponse('Account unavailable or origin rejected'),
        429: this.createSwaggerResponse('Too many session refresh requests'),
        500: this.createSwaggerResponse('Internal server error'),
      },
    });

    registry.registerPath({
      method: 'post',
      path: `${this.path}/forgot-password`,
      tags: ['Authentication'],
      summary: 'Request password reset code',
      description: 'Requests a password reset OTP for an eligible account.',
      request: this.createSwaggerRequest(forgotPasswordSchema),
      responses: {
        200: this.createSwaggerResponse('Password recovery request processed', forgotPasswordResponseSchema),
        403: this.createSwaggerResponse('Request origin rejected'),
        422: this.createSwaggerResponse('Validation failed'),
        429: this.createSwaggerResponse('Too many recovery requests'),
        500: this.createSwaggerResponse('Internal server error'),
      },
    });

    registry.registerPath({
      method: 'post',
      path: `${this.path}/verify-reset-otp`,
      tags: ['Authentication'],
      summary: 'Verify password reset OTP',
      description: 'Validates a password recovery OTP and issues a short-lived, single-use reset token.',
      request: this.createSwaggerRequest(verifyResetOTPSchema),
      responses: {
        200: this.createSwaggerResponse('Password reset code verified', verifyResetOTPResponseSchema),
        400: this.createSwaggerResponse('Invalid or expired verification code'),
        403: this.createSwaggerResponse('Request origin rejected'),
        422: this.createSwaggerResponse('Validation failed'),
        429: this.createSwaggerResponse('Maximum attempts or rate limit reached'),
        500: this.createSwaggerResponse('Internal server error'),
      },
    });

    registry.registerPath({
      method: 'post',
      path: `${this.path}/reset-password`,
      tags: ['Authentication'],
      summary: 'Reset account password',
      description: 'Changes the account password using a valid reset token and revokes existing authentication sessions.',
      request: this.createSwaggerRequest(resetPasswordSchema),
      responses: {
        200: this.createSwaggerResponse('Password reset successfully', resetPasswordResponseSchema),
        400: this.createSwaggerResponse('Invalid or expired password reset token'),
        403: this.createSwaggerResponse('Request origin rejected'),
        422: this.createSwaggerResponse('Validation failed'),
        429: this.createSwaggerResponse('Too many password reset attempts'),
        500: this.createSwaggerResponse('Internal server error'),
      },
    });

    registry.registerPath({
      method: 'get',
      path: `${this.path}/me`,
      tags: ['Authentication'],
      summary: 'Retrieve authenticated user',
      description: 'Returns the current authenticated user profile after validating the access token and authentication session.',
      security: [{ cookieAuth: [] }],
      responses: {
        200: this.createSwaggerResponse('Authenticated user retrieved successfully', currentUserResponseSchema),
        401: this.createSwaggerResponse('Authentication required or invalid session'),
        403: this.createSwaggerResponse('Account unavailable or email unverified'),
        429: this.createSwaggerResponse('Too many requests'),
        500: this.createSwaggerResponse('Internal server error'),
      },
    });
  }
}