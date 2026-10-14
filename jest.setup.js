/* eslint-env jest */
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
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
jest.mock('@react-native-clipboard/clipboard', () =>
  require('@react-native-clipboard/clipboard/jest/clipboard-mock.js'),
);
