process.env.NODE_ENV = 'test';
process.env.APP_NAME = 'ApplyHire';
process.env.API_VERSION = 'v1';
process.env.PORT = '5001';
process.env.FRONT_END_URL = 'http://localhost:3000';

process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017';
process.env.MONGODB_DATABASE = 'applyhire_v2_test';

process.env.JWT_ACCESS_SECRET = 'test-access-secret-not-for-production-use';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-not-for-production-use';
process.env.JWT_ACCESS_EXPIRY = '15m';
process.env.JWT_REFRESH_EXPIRY = '7d';

process.env.COOKIE_DOMAIN = '';
process.env.COOKIE_SECURE = 'false';
process.env.COOKIE_SAME_SITE = 'lax';

process.env.RATE_LIMIT_WINDOW_MS = '900000';
process.env.RATE_LIMIT_MAX_REQUESTS = '100';

process.env.SWAGGER_ENABLED = 'true';
process.env.LOG_LEVEL = 'error';
process.env.LOG_FORMAT = 'dev';