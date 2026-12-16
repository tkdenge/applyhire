import { Token } from 'typedi';

export interface IHealthStatus {
  service: string;
  version: string;
  status: 'healthy' | 'unhealthy';
  database: string;
  uptime: number;
  timestamp: string;
}

export interface IHealthService {
  getHealth(): IHealthStatus;
}

export const HEALTH_SERVICE_TOKEN = new Token<IHealthService>('IHealthService');