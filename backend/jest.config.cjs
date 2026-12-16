/** @type {import('jest').Config} */
const config = {
  testEnvironment: 'node',

  roots: ['<rootDir>/src', '<rootDir>/tests'],

  testMatch: ['**/*.test.ts', '**/*.spec.ts'],

  moduleFileExtensions: ['ts', 'js', 'json'],

  transform: {
    '^.+\\.tsx?$': [
      '@swc/jest',
      {
        swcrc: false,
        jsc: {
          parser: { syntax: 'typescript', decorators: true },
          transform: { legacyDecorator: true, decoratorMetadata: true, useDefineForClassFields: false },
          target: 'es2022',
        },
        module: { type: 'commonjs' },
      },
    ],

    '^.+\\.m?js$': [
      '@swc/jest',
      {
        swcrc: false,
        jsc: {
          parser: { syntax: 'ecmascript' },
          target: 'es2022',
        },
        module: { type: 'commonjs' },
      },
    ],
  },

  transformIgnorePatterns: ['/node_modules/(?!envalid/)'],

  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@config$': '<rootDir>/src/config/index.ts',
    '^@config/(.*)$': '<rootDir>/src/config/$1',
    '^@database$': '<rootDir>/src/database/index.ts',
    '^@database/(.*)$': '<rootDir>/src/database/$1',
    '^@controllers/(.*)$': '<rootDir>/src/controllers/$1',
    '^@interfaces/(.*)$': '<rootDir>/src/interfaces/$1',
    '^@lib/(.*)$': '<rootDir>/src/lib/$1',
    '^@middlewares/(.*)$': '<rootDir>/src/middlewares/$1',
    '^@models/(.*)$': '<rootDir>/src/models/$1',
    '^@repositories/(.*)$': '<rootDir>/src/repositories/$1',
    '^@routes/(.*)$': '<rootDir>/src/routes/$1',
    '^@services/(.*)$': '<rootDir>/src/services/$1',
    '^@types/(.*)$': '<rootDir>/src/types/$1',
    '^@utils/(.*)$': '<rootDir>/src/utils/$1',
    '^@validators/(.*)$': '<rootDir>/src/validators/$1',
  },

  setupFiles: ['reflect-metadata', '<rootDir>/tests/setup.ts'],

  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.d.ts',
    '!src/types/**',
    '!src/interfaces/**',
    '!src/scripts/**',
    '!src/tests/**',
    '!src/server.ts',
  ],

  coverageDirectory: 'coverage',

  coverageReporters: ['text', 'lcov', 'html'],

  clearMocks: true,
  restoreMocks: true,
  verbose: true,
  testTimeout: 15000,
};

module.exports = config;