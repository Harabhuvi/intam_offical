/** @type {import('@jest/types').Config.InitialOptions} */
module.exports = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: 'src',
  testRegex: '.*\\.spec\\.ts$',
  transform: { '^.+\\.(t|j)s$': 'ts-jest' },
  coverageDirectory: '../coverage',
  testEnvironment: 'node',
  collectCoverageFrom: ['**/*.service.ts', '**/*.util.ts', '**/*.vo.ts'],
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/$1' },
};
