import { cleanEnv, str, port, bool, num, url } from 'envalid';

import { Environment } from '@/types/enum/environment.enum';

const validateEnv = () => {
  return cleanEnv(process.env, {
    NODE_ENV: str({
      choices: Object.values(Environment),
      default: Environment.DEVELOPMENT,
    }),

    APP_NAME: str({ default: 'ApplyHire' }),
    API_VERSION: str({ default: 'v1' }),
    PORT: port({ default: 5000 }),
    FRONT_END_URL: url(),

    // Database
    MONGODB_URI: str(),
    MONGODB_DATABASE: str(),

    // Authentication
    JWT_ACCESS_SECRET: str(),
    JWT_REFRESH_SECRET: str(),
    JWT_ACCESS_EXPIRY: str({ default: '15m' }),
    JWT_REFRESH_EXPIRY: str({ default: '7d' }),

    // Cookies
    COOKIE_DOMAIN: str({ default: '' }),
    COOKIE_SECURE: bool({ default: false }),
    COOKIE_SAME_SITE: str({
      choices: ['strict', 'lax', 'none'],
      default: 'lax',
    }),

    // OTP verification
    OTP_EXPIRY_MINUTES: num({ default: 10 }),
    OTP_MAX_ATTEMPTS: num({ default: 5 }),
    OTP_RESEND_COOLDOWN_SECONDS: num({ default: 60 }),

    // Rate limiting
    RATE_LIMIT_WINDOW_MS: num({ default: 900000 }),
    RATE_LIMIT_MAX_REQUESTS: num({ default: 100 }),

    // Cloudflare R2
    R2_ACCOUNT_ID: str({ default: '' }),
    R2_ACCESS_KEY_ID: str({ default: '' }),
    R2_SECRET_ACCESS_KEY: str({ default: '' }),
    R2_BUCKET_NAME: str({ default: '' }),
    R2_ENDPOINT: str({ default: '' }),
    R2_SIGNED_URL_EXPIRY_SECONDS: num({ default: 300 }),

    // Brevo
    BREVO_API_KEY: str({ default: '' }),
    BREVO_SENDER_EMAIL: str({ default: '' }),
    BREVO_SENDER_NAME: str({ default: 'ApplyHire' }),

    // Logging
    LOG_LEVEL: str({
      choices: ['error', 'warn', 'info', 'http', 'verbose', 'debug', 'silly'],
      default: 'info',
    }),
    LOG_FORMAT: str({
      choices: ['combined', 'common', 'dev', 'short', 'tiny'],
      default: 'dev',
    }),

    // Swagger
    SWAGGER_ENABLED: bool({ default: true }),
  });
};

export default validateEnv;