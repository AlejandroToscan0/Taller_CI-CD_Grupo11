import base from './jest.config.js';

export default {
  ...base,
  testMatch: ['**/*.integration.spec.ts'],
};
