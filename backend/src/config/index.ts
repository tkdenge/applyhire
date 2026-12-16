import dotenv from 'dotenv';

import validateEnv from '@utils/validateEnv';
import { Environment } from '@/types/enum/environment.enum';

if (process.env.NODE_ENV !== Environment.TEST) {
  dotenv.config({ quiet: true });
}

const env = validateEnv();

export const {
  NODE_ENV,
  APP_NAME,
  API_VERSION,
  PORT,
  FRONT_END_URL,

  MONGODB_URI,
  MONGODB_DATABASE,

  JWT_ACCESS_SECRET,
  JWT_REFRESH_SECRET,
  JWT_ACCESS_EXPIRY,
  JWT_REFRESH_EXPIRY,

  COOKIE_DOMAIN,
  COOKIE_SECURE,
  COOKIE_SAME_SITE,

  OTP_EXPIRY_MINUTES,
  OTP_MAX_ATTEMPTS,
  OTP_RESEND_COOLDOWN_SECONDS,

  RATE_LIMIT_WINDOW_MS,
  RATE_LIMIT_MAX_REQUESTS,

  R2_ACCOUNT_ID,
  R2_ACCESS_KEY_ID,
  R2_SECRET_ACCESS_KEY,
  R2_BUCKET_NAME,
  R2_ENDPOINT,
  R2_SIGNED_URL_EXPIRY_SECONDS,

  BREVO_API_KEY,
  BREVO_SENDER_EMAIL,
  BREVO_SENDER_NAME,

  LOG_LEVEL,
  LOG_FORMAT,

  SWAGGER_ENABLED,
} = env;

export const IS_DEVELOPMENT = NODE_ENV === Environment.DEVELOPMENT;
export const IS_PRODUCTION = NODE_ENV === Environment.PRODUCTION;
export const IS_TEST = NODE_ENV === Environment.TEST;

export const API_PREFIX = `/api/${API_VERSION}`;

if (
  JWT_ACCESS_SECRET.length < 32 ||
  JWT_REFRESH_SECRET.length < 32
) {
  throw new Error('JWT secrets must contain at least 32 characters.');
}

if (JWT_ACCESS_SECRET === JWT_REFRESH_SECRET) {
  throw new Error('Access and refresh token secrets must be different.');
}

if (IS_PRODUCTION && !COOKIE_SECURE) {
  throw new Error('Secure cookies must be enabled in production.');
}

if (COOKIE_SAME_SITE === 'none' && !COOKIE_SECURE) {
  throw new Error('SameSite=None requires secure cookies.');
}