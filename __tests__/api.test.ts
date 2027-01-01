import {afterEach, expect, it, jest} from '@jest/globals';
import {NativeModules} from 'react-native';
import {API_URL} from 'react-native-dotenv';

const baseURL = (appInfo: unknown) => {
  NativeModules.AppInfo = appInfo;
  let url: string | undefined;
  jest.isolateModules(() => {
    url = require('../src/services/api').api.defaults.baseURL;
  });
  return url;
};

afterEach(() => {
  delete NativeModules.AppInfo;
});

it('uses the address the build was made with', () => {
  expect(baseURL({versionName: '1.0', apiUrl: 'https://api.example.com'})).toBe(
    'https://api.example.com',
  );
});

it.each([
  ['the build has none', {versionName: '1.0', apiUrl: ''}],
  ['there is no native module, as on iOS', undefined],
])("uses the .env file's address when %s", (_, appInfo) => {
  expect(API_URL).toBeTruthy();
  expect(baseURL(appInfo)).toBe(API_URL);
});
