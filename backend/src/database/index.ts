import mongoose from 'mongoose';

import { MONGODB_URI, MONGODB_DATABASE, IS_DEVELOPMENT } from '@config';
import { logger } from '@utils/logger';

mongoose.set('strictQuery', true);
mongoose.set('sanitizeFilter', true);
mongoose.set('debug', false);

mongoose.connection.on('connected', () => {
  logger.info('MongoDB connection established');
});

mongoose.connection.on('disconnected', () => {
  logger.warn('MongoDB connection disconnected');
});

mongoose.connection.on('reconnected', () => {
  logger.info('MongoDB connection re-established');
});

mongoose.connection.on('error', (error: Error) => {
  logger.error('MongoDB connection error', {
    error: error.name,
  });
});

export const connectDatabase = async (): Promise<void> => {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  try {
    await mongoose.connect(MONGODB_URI, {
      dbName: MONGODB_DATABASE,
      autoIndex: IS_DEVELOPMENT,
      autoCreate: IS_DEVELOPMENT,
      maxPoolSize: 10,
      minPoolSize: 0,
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
      socketTimeoutMS: 45000,
    });

    logger.info(`Connected to database: ${mongoose.connection.name}`);
  } catch (error: unknown) {
    const errorName = error instanceof Error ? error.name : 'UnknownError';

    logger.error(`Failed to connect to MongoDB: ${errorName}`);

    throw error;
  }
};

export const disconnectDatabase = async (): Promise<void> => {
  if (mongoose.connection.readyState === 0) {
    return;
  }

  await mongoose.disconnect();

  logger.info('MongoDB connection closed successfully');
};

export const isDatabaseConnected = (): boolean => {
  return mongoose.connection.readyState === 1;
};

export const getDatabaseStatus = (): string => {
  switch (mongoose.connection.readyState) {
    case 0:
      return 'disconnected';

    case 1:
      return 'connected';

    case 2:
      return 'connecting';

    case 3:
      return 'disconnecting';

    default:
      return 'unknown';
  }
};