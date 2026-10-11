module.exports = {
  presets: ['module:metro-react-native-babel-preset'],
  plugins: [
    [
      '@babel/plugin-transform-spread',
      {
        loose: true,
      },
    ],
    [
      'module:react-native-dotenv',
      {
        moduleName: 'react-native-dotenv',
        // Build profile: APP_ENV=staging loads .env.staging. Without it,
        // debug builds load .env.development and release builds
        // .env.production, each falling back to .env.
        envName: 'APP_ENV',
      },
    ],
    'react-native-reanimated/plugin',
  ],
};
