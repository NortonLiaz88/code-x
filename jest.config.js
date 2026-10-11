module.exports = {
  preset: 'react-native',
  // react-native-markdown-display ships untranspiled ES modules.
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|react-native-markdown-display)/)',
  ],
};
