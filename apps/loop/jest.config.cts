/* eslint-disable */
const { readFileSync } = require('fs');

// Reading the SWC compilation config for the spec files
const swcJestConfig = JSON.parse(readFileSync(`${__dirname}/.spec.swcrc`, 'utf-8'));

// Disable .swcrc look-up by SWC core because we're passing in swcJestConfig ourselves
swcJestConfig.swcrc = false;

module.exports = {
  displayName: '@quantm.io/loop',
  preset: '../../jest.preset.js',
  testEnvironment: 'node',
  transform: {
    '^.+\\.[tj]s$': ['@swc/jest', swcJestConfig],
  },
  moduleNameMapper: { '^~/(.*)$': '<rootDir>/src/$1' },
  moduleFileExtensions: ['ts', 'js', 'html'],
  // The okf specs assert the rexun repo's ADR corpus, which this package does not carry.
  testPathIgnorePatterns: ['/tools/okf/(show|search|okfs|log)\\.spec\\.ts$'],
  coverageDirectory: 'test-output/jest/coverage',
};
