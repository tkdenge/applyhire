import { z } from 'zod';

import { UserRole } from '@/types/enum/user-role.enum';
import { UserStatus } from '@/types/enum/user-status.enum';

const emailSchema = z.string().trim().toLowerCase().email('Please provide a valid email address').max(254);

const passwordSchema = z.string()
  .min(8, 'Password must contain at least 8 characters')
  .max(72, 'Password cannot exceed 72 characters')
  .refine(value => Buffer.byteLength(value, 'utf8') <= 72, 'Password cannot exceed 72 bytes');

const loginPasswordSchema = z.string()
  .min(1, 'Password is required')
  .max(72, 'Invalid password')
  .refine(value => Buffer.byteLength(value, 'utf8') <= 72, 'Invalid password');

const otpSchema = z.string().regex(/^\d{6}$/, 'Verification code must contain exactly 6 digits');

export const registerSchema = z.strictObject({
  name: z.string().trim().min(2, 'Name must contain at least 2 characters').max(100, 'Name cannot exceed 100 characters'),
  email: emailSchema,
  password: passwordSchema,
});

export const verifyEmailSchema = z.strictObject({
  email: emailSchema,
  code: otpSchema,
});

export const resendOTPSchema = z.strictObject({
  email: emailSchema,
});

export const loginSchema = z.strictObject({
  email: emailSchema,
  password: loginPasswordSchema,
});

export const userResponseSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.email(),
  role: z.enum(UserRole),
  status: z.enum(UserStatus),
  isEmailVerified: z.boolean(),
  emailVerifiedAt: z.iso.datetime().nullable(),
  lastLoginAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export const registerResponseSchema = z.object({
  status: z.literal(true),
  message: z.string(),
  data: z.object({
    email: z.email(),
    requiresVerification: z.boolean(),
    emailSent: z.boolean(),
  }),
});

export const verifyEmailResponseSchema = z.object({
  status: z.literal(true),
  message: z.string(),
  data: z.object({
    isEmailVerified: z.boolean(),
  }),
});

export const resendOTPResponseSchema = z.object({
  status: z.literal(true),
  message: z.string(),
  data: z.object({
    requested: z.boolean(),
  }),
});

export const loginResponseSchema = z.object({
  status: z.literal(true),
  message: z.string(),
  data: z.object({
    user: userResponseSchema,
  }),
});

export const logoutResponseSchema = z.object({
  status: z.literal(true),
  message: z.string(),
  data: z.object({
    loggedOut: z.boolean(),
  }),
});

export const authErrorResponseSchema = z.object({
  status: z.literal(false),
  message: z.string(),
  errors: z.array(
    z.object({
      field: z.string(),
      message: z.string(),
    }),
  ).optional(),
});

export const refreshResponseSchema = z.object({
  status: z.literal(true),
  message: z.string(),
  data: z.object({
    refreshed: z.boolean(),
  }),
});

export const currentUserResponseSchema = z.object({
  status: z.literal(true),
  message: z.string(),
  data: z.object({
    user: userResponseSchema,
  }),
});

export const forgotPasswordSchema = z.strictObject({
  email: emailSchema,
});

export const verifyResetOTPSchema = z.strictObject({
  email: emailSchema,
  code: otpSchema,
});

export const resetPasswordSchema = z.strictObject({
  email: emailSchema,
  resetToken: z.string().regex(
    /^[a-f0-9]{64}$/,
    'Invalid password reset token',
  ),
  password: passwordSchema,
});

export const forgotPasswordResponseSchema = z.object({
  status: z.literal(true),
  message: z.string(),
  data: z.object({
    requested: z.boolean(),
  }),
});

export const verifyResetOTPResponseSchema = z.object({
  status: z.literal(true),
  message: z.string(),
  data: z.object({
    resetToken: z.string(),
    expiresInSeconds: z.number(),
  }),
});

export const resetPasswordResponseSchema = z.object({
  status: z.literal(true),
  message: z.string(),
  data: z.object({
    passwordReset: z.boolean(),
  }),
});