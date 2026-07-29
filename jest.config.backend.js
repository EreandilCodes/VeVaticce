export default {
  testEnvironment: 'node',
  setupFiles: ['./backend/__tests__/setup-env.js'],
  transform: {},
  moduleFileExtensions: ['js', 'mjs'],
  testMatch: ['**/backend/__tests__/**/*.test.js'],
  verbose: true,
  testTimeout: 30000,
};
