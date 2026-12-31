import {AxiosError, AxiosHeaders} from 'axios';
import {afterEach, beforeEach, describe, expect, it, jest} from '@jest/globals';

jest.mock('react-native-toast-message', () => ({show: jest.fn()}));

/**
 * The rules of docs/firebase.md, one test each. Every test starts the
 * app again (`boot`), with what the last start left in storage, the way
 * a phone does.
 */

const KEYS = [
  'codex.monitoring.crashReports',
  'codex.monitoring.usageData',
  'codex.monitoring.notifications',
];

type Mock = jest.Mock<(...args: any[]) => any>;
type Mocks = Record<string, Record<string, Mock>>;

const PACKAGES = [
  'app',
  'crashlytics',
  'analytics',
  'perf',
  'messaging',
  'remote-config',
];

// What the phone's storage holds between starts.
let saved: Record<string, string> = {};
let storage: any;

const keep = async () => {
  if (!storage) {
    return;
  }
  saved = {};
  for (const key of KEYS) {
    const value = await storage.getItem(key);
    if (value !== null) {
      saved[key] = value;
    }
  }
};

/** A fresh start of the app. `firebase: false` is a build without the JSON. */
const boot = async ({firebase = true, notice = ''} = {}) => {
  await keep();
  jest.resetModules();
  storage = require('@react-native-async-storage/async-storage').default;
  for (const [key, value] of Object.entries(saved)) {
    await storage.setItem(key, value);
  }
  const mocks: Mocks = Object.fromEntries(
    PACKAGES.map(name => [name, require(`@react-native-firebase/${name}`)]),
  );
  mocks.app.getApps.mockReturnValue(firebase ? [{}] : []);
  const performance = {dataCollectionEnabled: false};
  mocks.perf.getPerformance.mockReturnValue(performance);
  mocks.crashlytics.getCrashlytics.mockReturnValue({});
  mocks.analytics.getAnalytics.mockReturnValue({});
  mocks.messaging.getMessaging.mockReturnValue({});
  mocks['remote-config'].getRemoteConfig.mockReturnValue({});
  mocks['remote-config'].getValue.mockReturnValue({
    getSource: () => (notice ? 'remote' : 'static'),
    asString: () => notice,
  });
  // Everything that talks to the phone resolves, as it does online.
  [
    mocks.crashlytics.deleteUnsentReports,
    mocks.crashlytics.setCrashlyticsCollectionEnabled,
    mocks.analytics.setConsent,
    mocks.analytics.setAnalyticsCollectionEnabled,
    mocks.analytics.resetAnalyticsData,
    mocks.messaging.setAutoInitEnabled,
    mocks.messaging.subscribeToTopic,
    mocks.messaging.unsubscribeFromTopic,
    mocks.messaging.deleteToken,
    mocks['remote-config'].activate,
    mocks['remote-config'].fetchConfig,
    mocks['remote-config'].reset,
  ].forEach(mock => mock.mockResolvedValue(undefined));

  const reactNative = require('react-native');
  const monitoring =
    require('../src/services/monitoring') as typeof import('../src/services/monitoring');
  const settings =
    require('../src/services/monitoring/settings') as typeof import('../src/services/monitoring/settings');
  await monitoring.startMonitoring();
  return {monitoring, settings, mocks, performance, reactNative};
};

/** Every call that reached a Firebase package, except asking for the apps. */
const firebaseCalls = (mocks: Mocks) =>
  Object.entries(mocks).flatMap(([name, functions]) =>
    Object.entries(functions)
      .filter(([fn, mock]) => fn !== 'getApps' && mock.mock.calls.length > 0)
      .map(([fn]) => `${name}.${fn}`),
  );

const flush = () => new Promise<void>(resolve => setImmediate(resolve));

beforeEach(() => {
  saved = {};
  storage = null;
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('a build without google-services.json', () => {
  it('never calls a Firebase package', async () => {
    const handler = ErrorUtils.getGlobalHandler();
    const {monitoring, mocks} = await boot({firebase: false});

    expect(monitoring.hasFirebase()).toBe(false);
    expect(await monitoring.setSwitch('crashReports', true)).toBe('failed');
    expect(await monitoring.setSwitch('usageData', true)).toBe('failed');
    expect(await monitoring.setSwitch('notifications', true)).toBe('failed');
    monitoring.trackEvent('tutor_conversation_started', {});
    monitoring.reportError(new Error('broken'), 'test');
    await monitoring.forgetSwitches();
    await flush();

    expect(firebaseCalls(mocks)).toEqual([]);
    expect(ErrorUtils.getGlobalHandler()).toBe(handler);
  });

  it('survives a Firebase package that throws', async () => {
    const {monitoring, mocks} = await boot({firebase: false});
    mocks.app.getApps.mockImplementation(() => {
      throw new Error('no native module');
    });
    expect(monitoring.hasFirebase()).toBe(false);
  });
});

describe('with Firebase and every switch off', () => {
  it('sends nothing and fetches nothing', async () => {
    const {monitoring, mocks} = await boot();

    monitoring.trackEvent('lesson_opened', {kind: 'quiz', unit: 'loops'});
    monitoring.reportError(new Error('broken'), 'test');
    await flush();

    expect(firebaseCalls(mocks)).toEqual([]);
  });
});

describe('usage data', () => {
  it('sends an event only after the switch is on', async () => {
    const {monitoring, mocks, performance} = await boot();

    expect(await monitoring.setSwitch('usageData', true)).toBe('done');
    monitoring.trackEvent('lesson_finished', {
      kind: 'MultipleChoice',
      unit: 'For loops',
      outcome: 'first_try',
    });

    expect(mocks.analytics.setAnalyticsCollectionEnabled).toHaveBeenCalledWith(
      expect.anything(),
      true,
    );
    expect(performance.dataCollectionEnabled).toBe(true);
    expect(mocks.analytics.setConsent).toHaveBeenCalledWith(expect.anything(), {
      analytics_storage: true,
      ad_storage: false,
      ad_user_data: false,
      ad_personalization: false,
    });
    expect(mocks.analytics.logEvent).toHaveBeenCalledWith(
      expect.anything(),
      'lesson_finished',
      {kind: 'multiplechoice', unit: 'for_loops', outcome: 'first_try'},
    );
  });

  it('off means off: stops, deletes what is unsent, resets the id', async () => {
    const {monitoring, mocks, performance} = await boot();
    await monitoring.setSwitch('usageData', true);
    mocks.analytics.logEvent.mockClear();

    await monitoring.setSwitch('usageData', false);
    monitoring.trackEvent('tutor_conversation_started', {});

    expect(mocks.analytics.logEvent).not.toHaveBeenCalled();
    expect(
      mocks.analytics.setAnalyticsCollectionEnabled,
    ).toHaveBeenLastCalledWith(expect.anything(), false);
    expect(performance.dataCollectionEnabled).toBe(false);
    expect(mocks.analytics.resetAnalyticsData).toHaveBeenCalledTimes(1);
    expect(mocks['remote-config'].reset).toHaveBeenCalledTimes(1);
  });

  it('remembers off after a restart', async () => {
    const first = await boot();
    await first.monitoring.setSwitch('usageData', true);
    await first.monitoring.setSwitch('usageData', false);

    const {monitoring, mocks} = await boot();
    monitoring.trackEvent('tutor_conversation_started', {});

    expect(firebaseCalls(mocks)).toEqual([]);
  });

  it('remembers on after a restart', async () => {
    const first = await boot();
    await first.monitoring.setSwitch('usageData', true);

    const {monitoring, mocks} = await boot();
    monitoring.trackEvent('tutor_conversation_started', {});

    expect(mocks.analytics.setAnalyticsCollectionEnabled).toHaveBeenCalledWith(
      expect.anything(),
      true,
    );
    expect(mocks.analytics.logEvent).toHaveBeenCalledTimes(1);
  });

  it('finishes at the next start a turning off that failed', async () => {
    const first = await boot();
    await first.monitoring.setSwitch('usageData', true);
    first.mocks.analytics.resetAnalyticsData.mockRejectedValue(new Error('x'));
    expect(await first.monitoring.setSwitch('usageData', false)).toBe('done');
    first.monitoring.trackEvent('tutor_conversation_started', {});
    expect(first.mocks.analytics.logEvent).not.toHaveBeenCalled();

    const {mocks} = await boot();
    expect(mocks.analytics.resetAnalyticsData).toHaveBeenCalledTimes(1);
    expect(
      mocks.analytics.setAnalyticsCollectionEnabled,
    ).toHaveBeenLastCalledWith(expect.anything(), false);

    // Done: the start after that calls nothing.
    expect(firebaseCalls((await boot()).mocks)).toEqual([]);
  });
});

describe('crash reports', () => {
  const failed = () =>
    new AxiosError(
      'Request failed for ana@example.com',
      AxiosError.ERR_BAD_RESPONSE,
      {
        headers: new AxiosHeaders(),
        url: 'https://api.example.com/profile/42',
        data: JSON.stringify({email: 'ana@example.com', password: 'typed-1'}),
      },
      {},
      {
        status: 500,
        statusText: '',
        headers: {},
        config: {headers: new AxiosHeaders()},
        data: {message: 'ana@example.com not found'},
      },
    );

  it('reports only after the switch is on, without what was unsent', async () => {
    const {monitoring, mocks} = await boot();
    monitoring.reportError(new Error('broken'), 'test');
    expect(mocks.crashlytics.recordError).not.toHaveBeenCalled();

    expect(await monitoring.setSwitch('crashReports', true)).toBe('done');
    const order = [
      mocks.crashlytics.deleteUnsentReports.mock.invocationCallOrder[0],
      mocks.crashlytics.setCrashlyticsCollectionEnabled.mock
        .invocationCallOrder[0],
    ];
    expect(order[0]).toBeLessThan(order[1]);
    expect(
      mocks.crashlytics.setCrashlyticsCollectionEnabled,
    ).toHaveBeenCalledWith(expect.anything(), true);

    monitoring.reportError(new Error('broken'), 'lesson.load');
    expect(mocks.crashlytics.recordError).toHaveBeenCalledTimes(1);
    expect(mocks.crashlytics.recordError.mock.calls[0][2]).toBe('lesson.load');
  });

  it('takes personal data out of what it sends', async () => {
    const {monitoring, mocks} = await boot();
    await monitoring.setSwitch('crashReports', true);

    monitoring.reportError(failed(), 'lesson.answer');
    monitoring.reportError(
      new Error(
        'No user ana.souza@example.com at https://api.example.com/users/7?token=abc, phone (92) 99999-1234, said "meu nome é Ana"',
      ),
      'test',
    );

    const sent = mocks.crashlytics.recordError.mock.calls.map(
      call => call[1] as Error,
    );
    expect(sent[0].message).toBe('HTTP 500');
    expect(sent[1].message).toBe(
      'No user [email] at [url] phone [number], said [text]',
    );
    const everything = JSON.stringify(
      sent.map(error => [error.name, error.message, error.stack]),
    );
    expect(everything).not.toMatch(/ana|example\.com|typed-1|99999|token=/i);
  });

  it('does not report being offline or signed out', async () => {
    const {monitoring, mocks} = await boot();
    await monitoring.setSwitch('crashReports', true);

    monitoring.reportError(
      new AxiosError('Network Error', AxiosError.ERR_NETWORK),
      'test',
    );
    const expired = failed();
    expired.response!.status = 401;
    monitoring.reportError(expired, 'test');

    expect(mocks.crashlytics.recordError).not.toHaveBeenCalled();
  });

  it('scrubs an unhandled error before anything else sees it', async () => {
    const next = jest.fn();
    ErrorUtils.setGlobalHandler(next);
    const dev = (globalThis as any).__DEV__;
    (globalThis as any).__DEV__ = false;
    try {
      const {monitoring, mocks} = await boot();
      // Also with the switch off: Crashlytics itself writes a crash down.
      ErrorUtils.getGlobalHandler()(new Error('Bad ana@example.com'), true);
      expect((next.mock.calls[0][0] as Error).message).toBe('Bad [email]');
      expect(next.mock.calls[0][1]).toBe(true);
      expect(mocks.crashlytics.recordError).not.toHaveBeenCalled();

      // The package's own handler goes on top when it is first used;
      // ours comes back in front of it.
      const ours = ErrorUtils.getGlobalHandler();
      mocks.crashlytics.getCrashlytics.mockImplementation(() => {
        ErrorUtils.setGlobalHandler(jest.fn());
        return {};
      });
      await monitoring.setSwitch('crashReports', true);
      expect(ErrorUtils.getGlobalHandler()).toBe(ours);

      ErrorUtils.getGlobalHandler()(new Error('Bad ana@example.com'), false);
      expect(
        (mocks.crashlytics.recordError.mock.calls[0][1] as Error).message,
      ).toBe('Bad [email]');
    } finally {
      (globalThis as any).__DEV__ = dev;
    }
  });

  it('off means off: stops and deletes what is unsent', async () => {
    const {monitoring, mocks} = await boot();
    await monitoring.setSwitch('crashReports', true);
    mocks.crashlytics.deleteUnsentReports.mockClear();

    await monitoring.setSwitch('crashReports', false);
    monitoring.reportError(new Error('broken'), 'test');

    expect(mocks.crashlytics.recordError).not.toHaveBeenCalled();
    expect(
      mocks.crashlytics.setCrashlyticsCollectionEnabled,
    ).toHaveBeenLastCalledWith(expect.anything(), false);
    expect(mocks.crashlytics.deleteUnsentReports).toHaveBeenCalledTimes(1);
  });

  it('keeps the last crash for sending when the switch was already on', async () => {
    const first = await boot();
    await first.monitoring.setSwitch('crashReports', true);

    const {mocks} = await boot();
    expect(mocks.crashlytics.deleteUnsentReports).not.toHaveBeenCalled();
    expect(
      mocks.crashlytics.setCrashlyticsCollectionEnabled,
    ).toHaveBeenCalledWith(expect.anything(), true);
  });
});

describe('notices', () => {
  const android = (
    reactNative: any,
    version: number,
    answer: 'granted' | 'denied' | 'never_ask_again',
  ) => {
    Object.defineProperty(reactNative.Platform, 'OS', {value: 'android'});
    Object.defineProperty(reactNative.Platform, 'Version', {value: version});
    return jest
      .spyOn(reactNative.PermissionsAndroid, 'request')
      .mockResolvedValue(answer);
  };

  it('asks Android when the switch is turned on, then subscribes', async () => {
    const {monitoring, mocks, reactNative} = await boot();
    const request = android(reactNative, 34, 'granted');

    expect(await monitoring.setSwitch('notifications', true)).toBe('done');

    expect(request).toHaveBeenCalledWith(
      'android.permission.POST_NOTIFICATIONS',
    );
    expect(mocks.messaging.subscribeToTopic).toHaveBeenCalledWith(
      expect.anything(),
      'news',
    );
  });

  it('a refused permission leaves the switch off', async () => {
    const {monitoring, mocks, reactNative} = await boot();
    android(reactNative, 34, 'denied');

    expect(await monitoring.setSwitch('notifications', true)).toBe('refused');

    expect(mocks.messaging.subscribeToTopic).not.toHaveBeenCalled();
    expect(mocks.messaging.setAutoInitEnabled).not.toHaveBeenCalled();
    // And it is still off after a restart.
    const again = await boot();
    expect(firebaseCalls(again.mocks)).toEqual([]);
  });

  it('does not ask before Android 13, which has no such permission', async () => {
    const {monitoring, reactNative} = await boot();
    const request = android(reactNative, 32, 'denied');

    expect(await monitoring.setSwitch('notifications', true)).toBe('done');
    expect(request).not.toHaveBeenCalled();
  });

  it('a subscription that fails leaves the switch off', async () => {
    const {monitoring, mocks, reactNative} = await boot();
    android(reactNative, 34, 'granted');
    mocks.messaging.subscribeToTopic.mockRejectedValue(new Error('offline'));

    expect(await monitoring.setSwitch('notifications', true)).toBe('failed');
    expect(mocks.messaging.deleteToken).toHaveBeenCalledTimes(1);
    expect(mocks.messaging.setAutoInitEnabled).toHaveBeenLastCalledWith(
      expect.anything(),
      false,
    );
  });

  it('off unsubscribes and deletes the token', async () => {
    const {monitoring, mocks, reactNative} = await boot();
    android(reactNative, 34, 'granted');
    await monitoring.setSwitch('notifications', true);

    await monitoring.setSwitch('notifications', false);

    expect(mocks.messaging.unsubscribeFromTopic).toHaveBeenCalledWith(
      expect.anything(),
      'news',
    );
    expect(mocks.messaging.deleteToken).toHaveBeenCalledTimes(1);
    expect(mocks.messaging.setAutoInitEnabled).toHaveBeenLastCalledWith(
      expect.anything(),
      false,
    );
  });

  it('shows nothing for a message that arrives while the app is open', async () => {
    const {monitoring, mocks, reactNative} = await boot();
    android(reactNative, 34, 'granted');
    const toast = require('react-native-toast-message').show as Mock;
    const alert = jest.spyOn(reactNative.Alert, 'alert');

    await monitoring.setSwitch('notifications', true);

    // No listener for the foreground: Firebase draws nothing itself then.
    expect(mocks.messaging.onMessage).not.toHaveBeenCalled();
    // In the background Android draws it; the app's handler does nothing.
    const background = mocks.messaging.setBackgroundMessageHandler.mock
      .calls[0][1] as (message: unknown) => Promise<void>;
    await background({notification: {title: 'Novidade', body: 'Texto'}});
    expect(toast).not.toHaveBeenCalled();
    expect(alert).not.toHaveBeenCalled();
  });
});

describe('settings from Firebase', () => {
  it('are not fetched while both switches that need them are off', async () => {
    const {monitoring, mocks} = await boot({notice: 'Manutenção hoje.'});
    await monitoring.setSwitch('crashReports', true);
    const again = await boot({notice: 'Manutenção hoje.'});

    expect(mocks['remote-config'].fetchConfig).not.toHaveBeenCalled();
    expect(again.mocks['remote-config'].fetchConfig).not.toHaveBeenCalled();
    expect(again.mocks['remote-config'].activate).not.toHaveBeenCalled();
  });

  it('a fetched value applies only at the next start', async () => {
    const first = await boot();
    await first.monitoring.setSwitch('usageData', true);

    // This start applies what the last one fetched, and fetches again.
    const {settings, mocks} = await boot({notice: 'Manutenção hoje.'});
    const read = () => {
      const React = require('react');
      const renderer = require('react-test-renderer');
      let notice = '';
      const Probe = () => {
        notice = settings.useSettings().notice;
        return null;
      };
      renderer.act(() => {
        renderer.create(React.createElement(Probe));
      });
      return notice;
    };
    expect(read()).toBe('Manutenção hoje.');
    expect(mocks['remote-config'].activate).toHaveBeenCalledTimes(1);
    expect(mocks['remote-config'].fetchConfig).toHaveBeenCalledTimes(1);

    // The fetch brought something new: nothing changes during this run,
    // even if the app asks again.
    mocks['remote-config'].getValue.mockReturnValue({
      getSource: () => 'remote',
      asString: () => 'Outro aviso.',
    });
    await settings.loadSettings();
    expect(read()).toBe('Manutenção hoje.');
    expect(mocks['remote-config'].activate).toHaveBeenCalledTimes(1);
  });

  it('uses the value in the code when nothing was fetched or it fails', async () => {
    const first = await boot();
    await first.monitoring.setSwitch('usageData', true);
    const {settings, mocks} = await boot();
    expect(settings.DEFAULT_SETTINGS).toEqual({notice: ''});
    expect(mocks['remote-config'].activate).toHaveBeenCalledTimes(1);
  });

  it('turns a notice into one short line of plain text', async () => {
    const {settings} = await boot({firebase: false});
    expect(
      settings.plainNotice('  <b>Manutenção</b>\nhoje\u2028às 14h.\u0007  '),
    ).toBe('Manutenção hoje às 14h.');
    expect(settings.plainNotice('a'.repeat(500))).toHaveLength(140);
    expect(settings.plainNotice('<script>alert(1)</script>')).toBe('alert(1)');
  });
});

describe('signing out or deleting the account', () => {
  it('turns every switch off, for the next person on this phone', async () => {
    const {monitoring, mocks, reactNative} = await boot();
    jest
      .spyOn(reactNative.PermissionsAndroid, 'request')
      .mockResolvedValue('granted');
    await monitoring.setSwitch('crashReports', true);
    await monitoring.setSwitch('usageData', true);
    await monitoring.setSwitch('notifications', true);

    await monitoring.forgetSwitches();

    expect(mocks.crashlytics.deleteUnsentReports).toHaveBeenCalledTimes(2);
    expect(mocks.analytics.resetAnalyticsData).toHaveBeenCalledTimes(1);
    expect(mocks.messaging.deleteToken).toHaveBeenCalledTimes(1);
    expect(mocks['remote-config'].reset).toHaveBeenCalled();
    expect(firebaseCalls((await boot()).mocks)).toEqual([]);
  });
});
