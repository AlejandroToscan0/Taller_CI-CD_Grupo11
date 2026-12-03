// Pruebas e2e: necesitan PostgreSQL con el esquema de database/01_schema.sql
import base from './jest.config.js';

export default {
  ...base,
  rootDir: '.',
  testMatch: ['**/*.e2e-spec.ts'],
  testTimeout: 30000,
};
