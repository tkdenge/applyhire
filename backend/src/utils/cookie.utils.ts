import type { CookieOptions, Response } from 'express';

import { COOKIE_DOMAIN, COOKIE_SECURE, COOKIE_SAME_SITE, API_PREFIX } from '@config';
import type { IAuthTokens } from '@/types/auth.types';
import { TokenUtils } from '@utils/token.utils';

export class CookieUtils {
  public static readonly ACCESS_TOKEN_COOKIE = 'accessToken';
  public static readonly REFRESH_TOKEN_COOKIE = 'refreshToken';

  private static getBaseOptions(): CookieOptions {
    return {
      httpOnly: true,
      secure: COOKIE_SECURE,
      sameSite: COOKIE_SAME_SITE as CookieOptions['sameSite'],
      ...(COOKIE_DOMAIN ? { domain: COOKIE_DOMAIN } : {}),
    };
  }

  private static getAccessTokenOptions(): CookieOptions {
    return {
      ...this.getBaseOptions(),
      path: API_PREFIX,
    };
  }

  private static getRefreshTokenOptions(): CookieOptions {
    return {
      ...this.getBaseOptions(),
      path: `${API_PREFIX}/auth`,
    };
  }

  public static setAuthCookies(res: Response, tokens: IAuthTokens): void {
    const accessPayload = TokenUtils.verifyAccessToken(tokens.accessToken);
    const refreshPayload = TokenUtils.verifyRefreshToken(tokens.refreshToken);

    const accessMaxAge = Math.max(0, accessPayload.exp * 1000 - Date.now());
    const refreshMaxAge = Math.max(0, refreshPayload.exp * 1000 - Date.now());

    res.cookie(this.ACCESS_TOKEN_COOKIE, tokens.accessToken, {
      ...this.getAccessTokenOptions(),
      maxAge: accessMaxAge,
    });

    res.cookie(this.REFRESH_TOKEN_COOKIE, tokens.refreshToken, {
      ...this.getRefreshTokenOptions(),
      maxAge: refreshMaxAge,
    });
  }

  public static clearAuthCookies(res: Response): void {
    res.clearCookie(this.ACCESS_TOKEN_COOKIE, this.getAccessTokenOptions());
    res.clearCookie(this.REFRESH_TOKEN_COOKIE, this.getRefreshTokenOptions());
  }
}