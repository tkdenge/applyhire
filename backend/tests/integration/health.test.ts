import 'reflect-metadata';

import request from 'supertest';
import { Container } from 'typedi';

import { App } from '../../src/app';
import { HealthRoute } from '../../src/routes/health/health.route';
import { getDatabaseStatus, isDatabaseConnected } from '../../src/database';
import { ResponseCode } from '../../src/types/enum/code-enum';

jest.mock('@database', () => ({
  connectDatabase: jest.fn().mockResolvedValue(undefined),
  disconnectDatabase: jest.fn().mockResolvedValue(undefined),
  getDatabaseStatus: jest.fn(),
  isDatabaseConnected: jest.fn(),
}));

const mockGetDatabaseStatus = jest.mocked(getDatabaseStatus);
const mockIsDatabaseConnected = jest.mocked(isDatabaseConnected);

describe('Health API', () => {
  let application: App;

  beforeAll(() => {
    application = new App([new HealthRoute()]);
  });

  beforeEach(() => {
    mockIsDatabaseConnected.mockReturnValue(true);
    mockGetDatabaseStatus.mockReturnValue('connected');
  });

  afterAll(async () => {
    await application.io.close();
    Container.reset();
  });

  describe('GET /api/v1/health', () => {
    it('should return HTTP 200 when the service is healthy', async () => {
      const response = await request(application.getServer()).get('/api/v1/health');

      expect(response.status).toBe(ResponseCode.SUCCESS);
      expect(response.body).toMatchObject({
        status: true,
        message: 'Service is healthy',
        data: {
          service: 'ApplyHire',
          version: 'v1',
          status: 'healthy',
          database: 'connected',
        },
      });
    });

    it('should return HTTP 503 when the database is disconnected', async () => {
      mockIsDatabaseConnected.mockReturnValue(false);
      mockGetDatabaseStatus.mockReturnValue('disconnected');

      const response = await request(application.getServer()).get('/api/v1/health');

      expect(response.status).toBe(ResponseCode.SERVICE_UNAVAILABLE);
      expect(response.body).toEqual({
        status: false,
        message: 'Service is unavailable',
      });
    });
  });

  describe('Unknown routes', () => {
    it('should return HTTP 404 for an unknown endpoint', async () => {
      const response = await request(application.getServer()).get('/api/v1/invalid');

      expect(response.status).toBe(ResponseCode.NOT_FOUND);
      expect(response.body).toEqual({
        status: false,
        message: 'Route not found: GET /api/v1/invalid',
      });
    });
  });

  describe('Swagger documentation', () => {
    it('should return the OpenAPI specification', async () => {
      const response = await request(application.getServer()).get('/api/v1/docs.json');

      expect(response.status).toBe(ResponseCode.SUCCESS);
      expect(response.body.openapi).toBe('3.0.0');
      expect(response.body.info.title).toBe('ApplyHire API');
      expect(response.body.paths).toHaveProperty('/health');
    });
  });

  describe('Security headers', () => {
    it('should include Helmet security headers', async () => {
      const response = await request(application.getServer()).get('/api/v1/health');

      expect(response.headers['x-content-type-options']).toBe('nosniff');
      expect(response.headers['x-frame-options']).toBeDefined();
      expect(response.headers['x-powered-by']).toBeUndefined();
    });
  });

  describe('CORS configuration', () => {
    it('should allow requests from the configured frontend', async () => {
      const response = await request(application.getServer()).get('/api/v1/health').set('Origin', 'http://localhost:3000');

      expect(response.headers['access-control-allow-origin']).toBe('http://localhost:3000');
      expect(response.headers['access-control-allow-credentials']).toBe('true');
    });

    it('should not grant CORS access to an untrusted origin', async () => {
      const response = await request(application.getServer()).get('/api/v1/health').set('Origin', 'https://untrusted.example');

      expect(response.headers['access-control-allow-origin']).not.toBe('https://untrusted.example');
    });
  });
});