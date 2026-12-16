import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { logger } from '@utils/logger';
import { ResponseCode } from '@/types/enum/code-enum';
import Utility from '@utils/index.utils';

interface HttpError extends Error {
  status?: number;
  statusCode?: number;
}

const isHttpError = (error: unknown): error is HttpError => {
  return error instanceof Error;
};

export const ErrorMiddleware = (error: unknown, req: Request, res: Response, next: NextFunction): void => {
  if (res.headersSent) {
    next(error);
    return;
  }

  if (error instanceof ZodError) {
    const errors = error.issues.map(issue => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));

    Utility.handleError(res, 'Validation failed', ResponseCode.INVALID_DATA, errors);
    return;
  }

  let statusCode = ResponseCode.SERVER_ERROR;
  let message = 'Something went wrong';

  if (isHttpError(error)) {
    const candidate = error.statusCode ?? error.status;

    if (typeof candidate === 'number' && Number.isInteger(candidate) && candidate >= 400 && candidate <= 599) {
      statusCode = candidate;
    }

    if (statusCode < 500) {
      message = error.message || 'Request failed';
    }
  }

  const logMessage = `[${req.method}] ${req.path} >> StatusCode:: ${statusCode}`;

  if (statusCode >= 500) {
    logger.error(logMessage, { error: error instanceof Error ? error.name : 'UnknownError' });
  } else {
    logger.warn(logMessage);
  }

  Utility.handleError(res, message, statusCode);
};