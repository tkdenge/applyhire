import { Router } from 'express';
import { z } from 'zod';
import { HealthController } from '@controllers/health/health.controller';
import type { Routes } from '@/types/routes.interface';
import { registry } from '@lib/openapi';

export class HealthRoute implements Routes {
  public path = '/health';
  public router = Router();

  private readonly healthController = new HealthController();

  constructor() {
    this.initializeRoutes();
    this.initializeSwagger();
  }

  private initializeRoutes(): void {
    this.router.get(this.path, this.healthController.getHealth);
  }

  private initializeSwagger(): void {
    registry.registerPath({
      method: 'get',
      path: this.path,
      tags: ['Health'],
      summary: 'Check application health',
      description: 'Returns the current application and database connection status.',
      responses: {
        200: {
          description: 'Service is healthy',
          content: {
            'application/json': {
              schema: z.object({
                status: z.literal(true),
                message: z.string(),
                data: z.object({
                  service: z.string(),
                  version: z.string(),
                  status: z.literal('healthy'),
                  database: z.string(),
                  uptime: z.number(),
                  timestamp: z.string(),
                }),
              }),
            },
          },
        },
        503: {
          description: 'Service is unavailable',
          content: {
            'application/json': {
              schema: z.object({
                status: z.literal(false),
                message: z.string(),
              }),
            },
          },
        },
      },
    });
  }
}