import 'reflect-metadata';

import { App } from './app';
import { HealthRoute } from '@routes/health/health.route';
import { AuthRoute } from '@routes/auth/auth.route';
import { logger } from '@utils/logger';

const bootstrap = async (): Promise<void> => {
  const app = new App([
    new HealthRoute(),
    new AuthRoute(),
  ]);

  try {
    await app.listen();
  } catch (error: unknown) {
    const errorName = error instanceof Error ? error.name : 'UnknownError';
    const errorCode = error instanceof Error ? (error as NodeJS.ErrnoException).code : undefined;

    logger.error(`Application startup failed: ${errorName}${errorCode ? ` (${errorCode})` : ''}`);

    await app.shutdown('STARTUP_ERROR', 1);
  }
};

void bootstrap().catch((error: unknown) => {
  const errorName = error instanceof Error ? error.name : 'UnknownError';

  logger.error(`Application initialization failed: ${errorName}`);

  process.exitCode = 1;
});