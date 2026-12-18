import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';

import { JWT_REFRESH_SECRET, OTP_EXPIRY_MINUTES } from '@config';
import type { IGeneratedOTP } from '@/types/auth.types';

export class OTPUtils {
  public static generateOTP(): IGeneratedOTP {
    const code = randomInt(0, 1000000).toString().padStart(6, '0');
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

    return { code, expiresAt };
  }

  public static hashOTP(code: string, challengeId: string): string {
    return createHmac('sha256', JWT_REFRESH_SECRET).update(`otp:${challengeId}:${code}`).digest('hex');
  }

  public static verifyOTP(code: string, challengeId: string, hashedOTP: string): boolean {
    if (!/^\d{6}$/.test(code) || !/^[a-f0-9]{64}$/i.test(hashedOTP)) {
      return false;
    }

    const generatedHash = Buffer.from(this.hashOTP(code, challengeId), 'hex');
    const storedHash = Buffer.from(hashedOTP, 'hex');

    return timingSafeEqual(generatedHash, storedHash);
  }

  public static isExpired(expiresAt: Date): boolean {
    return !Number.isFinite(expiresAt.getTime()) || Date.now() >= expiresAt.getTime();
  }
}