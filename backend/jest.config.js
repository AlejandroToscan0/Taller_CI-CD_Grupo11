// Configuracion de Jest para pruebas unitarias.
// El proyecto es ESM (NestJS 12), por eso se usa ts-jest con useESM
// y se quita la extension .js de los imports relativos al resolverlos.
export default {
  rootDir: 'src',
  testMatch: ['**/*.spec.ts', '!**/*.integration.spec.ts'],
  moduleFileExtensions: ['ts', 'js', 'json'],
  extensionsToTreatAsEsm: ['.ts'],
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1',
  },
  transform: {
    '^.+\\.ts$': ['ts-jest', { useESM: true }],
  },
  coverageDirectory: '../coverage',
  coverageReporters: ['text', 'lcov'],
  testEnvironment: 'node',
  verbose: true,
};
