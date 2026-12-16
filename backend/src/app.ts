import 'reflect-metadata';

import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { rateLimit } from 'express-rate-limit';
import swaggerUi from 'swagger-ui-express';
import { Container } from 'typedi';
import { createServer, type Server as HttpServer } from 'node:http';
import { Server as SocketIOServer } from 'socket.io';

import { APP_NAME, NODE_ENV, PORT, API_PREFIX, FRONT_END_URL, LOG_FORMAT, IS_PRODUCTION, IS_TEST, SWAGGER_ENABLED, RATE_LIMIT_WINDOW_MS, RATE_LIMIT_MAX_REQUESTS } from '@config';
import { connectDatabase, disconnectDatabase } from '@database';
import { ErrorMiddleware } from '@middlewares/ErrorMiddleware';
import { logger, stream } from '@utils/logger';
import Utility from '@utils/index.utils';
import type { Routes } from '@/types/routes.interface';
import { ResponseCode } from '@/types/enum/code-enum';
import { generateOpenApiDocument } from '@lib/openapi';
import { HEALTH_SERVICE_TOKEN } from '@interfaces/health/IHealthService.interface';
import { HealthService } from '@services/health/health.service';

export class App {
  public readonly app: express.Application;
  public readonly server: HttpServer;
  public readonly io: SocketIOServer;
  public readonly env: string;
  public readonly port: number;

  private isShuttingDown = false;

  private readonly corsOptions: cors.CorsOptions = {
    origin: FRONT_END_URL,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept', 'X-Requested-With', 'X-CSRF-Token'],
    credentials: true,
    optionsSuccessStatus: ResponseCode.SUCCESS,
  };

  constructor(routes: Routes[]) {
    this.app = express();
    this.env = NODE_ENV;
    this.port = PORT;
    this.server = createServer(this.app);

    this.io = new SocketIOServer(this.server, {
      path: `${API_PREFIX}/socket.io`,
      cors: {
        origin: FRONT_END_URL,
        methods: ['GET', 'POST'],
        credentials: true,
      },
      allowRequest: (req, callback) => {
        callback(null, req.headers.origin === FRONT_END_URL);
      },
    });

    this.initializeInterfaces();
    this.initializeMiddlewares();
    this.initializeRoutes(routes);
    this.initializeSwagger();
    this.initializeSocket();
    this.initializeErrorHandling();
    this.initializeUnhandledErrorHandling();
  }

  public async listen(): Promise<void> {
    await connectDatabase();

    if (this.isShuttingDown) {
      await disconnectDatabase();
      return;
    }

    await new Promise<void>((resolve, reject) => {
      const handleError = (error: Error): void => {
        reject(error);
      };

      this.server.once('error', handleError);

      this.server.listen(this.port, '0.0.0.0', () => {
        this.server.off('error', handleError);

        logger.info('==================================');
        logger.info(`Application: ${APP_NAME}`);
        logger.info(`Environment: ${this.env}`);
        logger.info(`App listening on port ${this.port}`);
        logger.info('Socket.IO initialized');
        logger.info(`Health: http://localhost:${this.port}${API_PREFIX}/health`);

        if (SWAGGER_ENABLED) {
          logger.info(`Swagger: http://localhost:${this.port}${API_PREFIX}/docs`);
        }

        logger.info('==================================');

        resolve();
      });
    });

    this.server.on('error', error => {
      logger.error(`HTTP server error: ${error.name}`);
      void this.shutdown('SERVER_ERROR', 1);
    });
  }

  public getServer(): express.Application {
    return this.app;
  }

  private initializeInterfaces(): void {
    Container.set(HEALTH_SERVICE_TOKEN, new HealthService());
  }

  private initializeMiddlewares(): void {
    this.app.disable('x-powered-by');

    if (IS_PRODUCTION) {
      this.app.set('trust proxy', 1);
    }

    if (!IS_TEST) {
      this.app.use(morgan(LOG_FORMAT, { stream }));
    }

    this.app.use(helmet({ crossOriginEmbedderPolicy: false }));
    this.app.use(cors(this.corsOptions));
    this.app.use(express.json({ limit: '1mb' }));
    this.app.use(express.urlencoded({ extended: false, limit: '1mb' }));
    this.app.use(cookieParser());

    this.app.use(
      API_PREFIX,
      rateLimit({
        windowMs: RATE_LIMIT_WINDOW_MS,
        limit: RATE_LIMIT_MAX_REQUESTS,
        standardHeaders: 'draft-8',
        legacyHeaders: false,
        skip: req => req.path === '/health',
        handler: (_req, res) => {
          Utility.handleError(res, 'Too many requests. Please try again later.', ResponseCode.TOO_MANY_REQUESTS);
        },
      }),
    );
  }

  private initializeRoutes(routes: Routes[]): void {
    routes.forEach(route => {
      this.app.use(API_PREFIX, route.router);
    });
  }

  private initializeSwagger(): void {
    if (!SWAGGER_ENABLED) {
      return;
    }

    const swaggerDocument = generateOpenApiDocument();

    this.app.get(`${API_PREFIX}/docs.json`, (_req, res) => {
      res.json(swaggerDocument);
    });

    this.app.use(
      `${API_PREFIX}/docs`,
      helmet({
        crossOriginEmbedderPolicy: false,
        contentSecurityPolicy: {
          directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            imgSrc: ["'self'", 'data:'],
            connectSrc: ["'self'"],
          },
        },
      }),
      swaggerUi.serve,
      swaggerUi.setup(swaggerDocument, {
        customSiteTitle: `${APP_NAME} API Documentation`,
        swaggerOptions: {
          persistAuthorization: false,
          withCredentials: true,
        },
      }),
    );

    logger.info(`Swagger documentation initialized at ${API_PREFIX}/docs`);
  }

  private initializeSocket(): void {
    this.io.use((_socket, next) => {
      next(new Error('Socket authentication is not yet available'));
    });
  }

  private initializeErrorHandling(): void {
    this.app.use((req, res) => {
      Utility.handleError(res, `Route not found: ${req.method} ${req.path}`, ResponseCode.NOT_FOUND);
    });

    this.app.use(ErrorMiddleware);
  }

  private initializeUnhandledErrorHandling(): void {
    if (IS_TEST) {
      return;
    }

    process.once('SIGINT', () => {
      void this.shutdown('SIGINT');
    });

    process.once('SIGTERM', () => {
      void this.shutdown('SIGTERM');
    });

    process.on('unhandledRejection', () => {
      logger.error('Unhandled promise rejection');
      void this.shutdown('UNHANDLED_REJECTION', 1);
    });

    process.on('uncaughtException', error => {
      logger.error(`Uncaught exception: ${error.name}`);
      void this.shutdown('UNCAUGHT_EXCEPTION', 1);
    });
  }

  public async shutdown(signal: string, exitCode = 0): Promise<void> {
    if (this.isShuttingDown) {
      return;
    }

    this.isShuttingDown = true;

    logger.info(`Shutdown initiated: ${signal}`);

    const timeout = setTimeout(() => {
      logger.error('Graceful shutdown timed out');
      process.exit(1);
    }, 10000);

    timeout.unref();

    try {
      try {
        await this.io.close();
      } finally {
        await disconnectDatabase();
      }

      logger.info('Application shut down successfully');
      process.exitCode = exitCode;
    } catch (error: unknown) {
      logger.error('Application shutdown failed', { error: error instanceof Error ? error.name : 'UnknownError' });
      process.exitCode = 1;
    } finally {
      clearTimeout(timeout);
    }
  }
}