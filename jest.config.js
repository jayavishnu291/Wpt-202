module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testMatch: ['<rootDir>/tests/**/*.test.ts', '<rootDir>/src/**/*.test.ts'],
  // These run with their own runners (see "test:garden" and "test:text" in package.json)
  testPathIgnorePatterns: [
    '/node_modules/',
    '<rootDir>/src/domain/flowers.test.ts',
    '<rootDir>/src/domain/gardenLayout.test.ts',
    '<rootDir>/src/text/__tests__/',
  ],
  transform: {
    '^.+\\.tsx?$': ['ts-jest', {
      tsconfig: 'tsconfig.json',
    }],
  },
  clearMocks: true,
};
