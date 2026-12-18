import jwt, { type SignOptions } from 'jsonwebtoken';
import { createHash, randomUUID } from 'node:crypto';
import { isObjectIdOrHexString } from 'mongoose';
import { z } from 'zod';

import { APP_NAME, JWT_ACCESS_SECRET, JWT_REFRESH_SECRET, JWT_ACCESS_EXPIRY, JWT_REFRESH_EXPIRY } from '@config';
import type { IAccessTokenPayload, IRefreshTokenPayload, IAuthTokens } from '@/types/auth.types';
import { UserRole } from '@/types/enum/user-role.enum';

const objectIdSchema = z.string().refine(value => isObjectIdOrHexString(value));

const accessTokenSchema = z.object({
  sub: objectIdSchema,
  role: z.enum(UserRole),
  sessionId: objectIdSchema,
  type: z.literal('access'),
  iat: z.number().int().nonnegative(),
  exp: z.number().int().positive(),
});

const refreshTokenSchema = z.object({
  sub: objectIdSchema,
  sessionId: objectIdSchema,
  jti: z.uuid(),
  type: z.literal('refresh'),
  iat: z.number().int().nonnegative(),
  exp: z.number().int().positive(),
});

export class TokenUtils {
  public static generateAccessToken(userId: string, role: UserRole, sessionId: string): string {
    return jwt.sign(
      { sub: userId, role, sessionId, type: 'access' },
      JWT_ACCESS_SECRET,
      {
        algorithm: 'HS256',
        expiresIn: JWT_ACCESS_EXPIRY as SignOptions['expiresIn'],
        issuer: APP_NAME,
        audience: `${APP_NAME}:access`,
      },
    );
  }

  public static generateRefreshToken(userId: string, sessionId: string): string {
    return jwt.sign(
      { sub: userId, sessionId, jti: randomUUID(), type: 'refresh' },
      JWT_REFRESH_SECRET,
      {
        algorithm: 'HS256',
        expiresIn: JWT_REFRESH_EXPIRY as SignOptions['expiresIn'],
        issuer: APP_NAME,
        audience: `${APP_NAME}:refresh`,
      },
    );
  }

  public static generateAuthTokens(userId: string, role: UserRole, sessionId: string): IAuthTokens {
    return {
      accessToken: this.generateAccessToken(userId, role, sessionId),
      refreshToken: this.generateRefreshToken(userId, sessionId),
    };
  }

  public static verifyAccessToken(token: string): IAccessTokenPayload {
    const payload = jwt.verify(token, JWT_ACCESS_SECRET, {
      algorithms: ['HS256'],
      issuer: APP_NAME,
      audience: `${APP_NAME}:access`,
    });

    return accessTokenSchema.parse(payload);
  }

  public static verifyRefreshToken(token: string): IRefreshTokenPayload {
    const payload = jwt.verify(token, JWT_REFRESH_SECRET, {
      algorithms: ['HS256'],
      issuer: APP_NAME,
      audience: `${APP_NAME}:refresh`,
    });

    return refreshTokenSchema.parse(payload);
  }

  public static hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}