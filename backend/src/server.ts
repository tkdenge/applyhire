import 'reflect-metadata';

import { App } from './app';
import { HealthRoute } from '@routes/health/health.route';
import { logger } from '@utils/logger';

const bootstrap = async (): Promise<void> => {
  const app = new App([
    new HealthRoute(),
  ]);

  try {
    await app.listen();
  } catch (error: unknown) {
    logger.error('Application startup failed', {
      error: error instanceof Error ? error.name : 'UnknownError',
      code: (error as NodeJS.ErrnoException)?.code,
    });
    await app.shutdown('STARTUP_ERROR', 1);
  }
};

void bootstrap().catch((error: unknown) => {
  logger.error('Application initialization failed', { error: error instanceof Error ? error.name : 'UnknownError' });
  process.exitCode = 1;
});