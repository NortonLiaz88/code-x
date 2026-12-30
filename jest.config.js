module.exports = {
  preset: '@react-native/jest-preset',
  setupFiles: ['<rootDir>/jest.setup.js'],
  moduleNameMapper: {'\\.svg$': '<rootDir>/__mocks__/svg.js'},
  // With a cold cache, a file's first test also waits for React Native to be
  // transformed, which takes longer than Jest's 5 s on a busy machine.
  testTimeout: 30000,
  // These packages ship untranspiled ES modules.
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|@react-native-async-storage|@react-navigation|react-native-markdown-display)/)',
  ],
};
