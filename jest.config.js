module.exports = {
  preset: 'react-native',
  setupFiles: ['<rootDir>/jest.setup.js'],
  moduleNameMapper: {'\\.svg$': '<rootDir>/__mocks__/svg.js'},
  // With a cold cache, a file's first test also waits for React Native to be
  // transformed, which takes longer than Jest's 5 s on a busy machine.
  testTimeout: 30000,
  // react-native-markdown-display ships untranspiled ES modules.
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|react-native-markdown-display)/)',
  ],
};
