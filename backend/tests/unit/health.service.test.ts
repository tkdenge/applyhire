import { HealthService } from '../../src/services/health/health.service';
import { getDatabaseStatus, isDatabaseConnected } from '../../src/database';

jest.mock('@database', () => ({
  getDatabaseStatus: jest.fn(),
  isDatabaseConnected: jest.fn(),
}));

const mockGetDatabaseStatus = jest.mocked(getDatabaseStatus);
const mockIsDatabaseConnected = jest.mocked(isDatabaseConnected);

describe('HealthService', () => {
  const healthService = new HealthService();

  beforeEach(() => {
    mockIsDatabaseConnected.mockReturnValue(true);
    mockGetDatabaseStatus.mockReturnValue('connected');
  });

  it('should return a healthy status when MongoDB is connected', () => {
    const result = healthService.getHealth();

    expect(result).toMatchObject({
      service: 'ApplyHire',
      version: 'v1',
      status: 'healthy',
      database: 'connected',
    });
  });

  it('should return an unhealthy status when MongoDB is disconnected', () => {
    mockIsDatabaseConnected.mockReturnValue(false);
    mockGetDatabaseStatus.mockReturnValue('disconnected');

    const result = healthService.getHealth();

    expect(result.status).toBe('unhealthy');
    expect(result.database).toBe('disconnected');
  });

  it('should return a valid timestamp', () => {
    const result = healthService.getHealth();

    expect(Number.isNaN(Date.parse(result.timestamp))).toBe(false);
  });

  it('should return a non-negative uptime', () => {
    const result = healthService.getHealth();

    expect(result.uptime).toBeGreaterThanOrEqual(0);
  });
});