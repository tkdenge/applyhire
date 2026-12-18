import { parseCookie } from 'cookie';

import { CookieUtils } from '@utils/cookie.utils';

export class SocketUtils {
  public static getAccessToken(cookieHeader?: string): string | undefined {
    if (!cookieHeader) {
      return undefined;
    }

    const cookies = parseCookie(cookieHeader);
    const accessToken = cookies[CookieUtils.ACCESS_TOKEN_COOKIE];

    return typeof accessToken === 'string' && accessToken.length > 0
      ? accessToken
      : undefined;
  }

  public static getUserRoom(userId: string): string {
    return `user:${userId}`;
  }

  public static getSessionRoom(sessionId: string): string {
    return `session:${sessionId}`;
  }
}