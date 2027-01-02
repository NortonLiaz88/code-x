import {afterEach, describe, expect, it, jest} from '@jest/globals';
import {readFileSync} from 'fs';
import {join} from 'path';
import {NativeModules} from 'react-native';

const load = (environment: string | undefined) => {
  NativeModules.AppInfo = environment && {environment};
  const build = {} as {realData: boolean; topic: string};
  jest.isolateModules(() => {
    build.realData = require('../src/config/environment').HAS_REAL_DATA;
    build.topic = require('../src/services/monitoring/switches').NEWS_TOPIC;
  });
  return build;
};

afterEach(() => {
  delete NativeModules.AppInfo;
});

// Real data also means no test login (use-auth.tsx).
describe('what each build is', () => {
  it.each([
    ['staging', {realData: false, topic: 'news-staging'}],
    ['beta', {realData: true, topic: 'news'}],
    ['prod', {realData: true, topic: 'news'}],
    // iOS has no AppInfo, and one build.
    [undefined, {realData: false, topic: 'news'}],
  ])('%s', (environment, expected) => {
    expect(load(environment)).toEqual(expected);
  });
});

it('testers and students get their builds without choosing an address', () => {
  ['beta.yml', 'release.yml'].forEach(workflow => {
    const steps = readFileSync(
      join(__dirname, '../.github/workflows', workflow),
      'utf8',
    );
    expect(steps).not.toMatch(/api_?url/i);
    expect(steps).not.toContain('.env');
    expect(steps.indexOf('check_apk.sh')).toBeGreaterThan(
      steps.indexOf('gradlew'),
    );
    expect(steps.indexOf('upload-artifact')).toBeGreaterThan(
      steps.indexOf('check_apk.sh'),
    );
  });
});
