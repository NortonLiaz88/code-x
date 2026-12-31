/* eslint-env jest */
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest'),
);
jest.mock('@react-native-community/netinfo', () =>
  require('@react-native-community/netinfo/jest/netinfo-mock.js'),
);
// An in-memory stand-in for the Keystore, one entry per service.
jest.mock('react-native-keychain', () => {
  const entries = new Map();
  return {
    setGenericPassword: jest.fn(async (username, password, options = {}) => {
      entries.set(options.service, {username, password});
      return true;
    }),
    getGenericPassword: jest.fn(
      async (options = {}) => entries.get(options.service) ?? false,
    ),
    resetGenericPassword: jest.fn(async (options = {}) =>
      entries.delete(options.service),
    ),
  };
});
// Published as ES modules, which Jest can't load: a name to find it by.
// DoneMark draws with it, on screens that every stack can open.
jest.mock('react-native-vector-icons/Feather', () => 'FeatherIcon');
jest.mock('@react-native-clipboard/clipboard', () =>
  require('@react-native-clipboard/clipboard/jest/clipboard-mock.js'),
);

// Firebase, in one place. Every function is a jest.fn(), and getApps()
// returns no app: a build without google-services.json, which is what
// the tests of the rest of the app run as. __tests__/monitoring.test.ts
// gives it an app.
const mockFunctions = (...names) =>
  Object.fromEntries(names.map(name => [name, jest.fn()]));
jest.mock('@react-native-firebase/app', () => ({
  getApps: jest.fn(() => []),
}));
jest.mock('@react-native-firebase/crashlytics', () =>
  mockFunctions(
    'getCrashlytics',
    'recordError',
    'deleteUnsentReports',
    'setCrashlyticsCollectionEnabled',
  ),
);
jest.mock('@react-native-firebase/analytics', () =>
  mockFunctions(
    'getAnalytics',
    'logEvent',
    'setConsent',
    'setAnalyticsCollectionEnabled',
    'resetAnalyticsData',
  ),
);
jest.mock('@react-native-firebase/messaging', () =>
  mockFunctions(
    'getMessaging',
    'setAutoInitEnabled',
    'setBackgroundMessageHandler',
    'subscribeToTopic',
    'deleteToken',
    'onMessage',
  ),
);
jest.mock('@react-native-firebase/remote-config', () =>
  mockFunctions(
    'getRemoteConfig',
    'activate',
    'fetchConfig',
    'getValue',
    'reset',
  ),
);
