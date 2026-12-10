// Pruebas e2e: necesitan PostgreSQL con el esquema de database/01_schema.sql
import base from './jest.config.js';

export default {
  ...base,
  rootDir: '.',
  testMatch: ['**/*.e2e-spec.ts'],
  // auth.e2e-spec.ts usa su propia base (bancamovil_test): npm run test:e2e:lab04
  testPathIgnorePatterns: ['/node_modules/', 'auth\\.e2e-spec\\.ts$'],
  testTimeout: 30000,
};
