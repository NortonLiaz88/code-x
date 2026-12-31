module.exports = {
  project: {
    ios: {},
    android: {},
  },
  assets: ['./src/assets/fonts/'],
  dependencies: {
    'react-native-vector-icons': {
      platforms: {
        ios: null,
      },
    },
    // Firebase is Android only for now (docs/firebase.md): on iOS the
    // packages are not linked, and the app runs as a build without it.
    ...Object.fromEntries(
      [
        'app',
        'analytics',
        'crashlytics',
        'messaging',
        'perf',
        'remote-config',
      ].map(name => [
        `@react-native-firebase/${name}`,
        {platforms: {ios: null}},
      ]),
    ),
  },
};
