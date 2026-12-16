import winston from 'winston';

import { APP_NAME, IS_PRODUCTION, IS_TEST, LOG_LEVEL } from '@config';

const { combine, timestamp, printf, colorize, errors, json } = winston.format;

const developmentFormat = combine(
  colorize({ all: true }),
  timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  errors({ stack: true }),
  printf(({ timestamp, level, message, stack }) => {
    return `${timestamp} [${level}] ${stack ?? message}`;
  }),
);

const productionFormat = combine(
  timestamp(),
  errors({ stack: true }),
  json(),
);

export const logger = winston.createLogger({
  level: LOG_LEVEL,

  silent: IS_TEST,

  defaultMeta: {
    service: APP_NAME,
  },

  format: IS_PRODUCTION
    ? productionFormat
    : developmentFormat,

  transports: [
    new winston.transports.Console(),
  ],

  exitOnError: false,
});

export const stream = {
  write: (message: string): void => {
    logger.http(message.trim());
  },
};