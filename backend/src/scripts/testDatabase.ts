import 'reflect-metadata';

import {
  connectDatabase,
  disconnectDatabase,
  getDatabaseStatus,
  isDatabaseConnected,
} from '@database';

import { logger } from '@utils/logger';

const testDatabase = async (): Promise<void> => {
  try {
    logger.info('Testing MongoDB connection...');

    await connectDatabase();

    if (!isDatabaseConnected()) {
      throw new Error('Database connection could not be verified');
    }

    logger.info(`Database status: ${getDatabaseStatus()}`);
    logger.info('Database connection test passed');
  } catch (error: unknown) {
    logger.error('Database connection test failed', {
      error: error instanceof Error ? error.name : 'UnknownError',
    });

    process.exitCode = 1;
  } finally {
    try {
      await disconnectDatabase();
    } catch (error: unknown) {
      logger.error('Database disconnection failed', {
        error: error instanceof Error ? error.name : 'UnknownError',
      });

      process.exitCode = 1;
    }
  }
};

void testDatabase();