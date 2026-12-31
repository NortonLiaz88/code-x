import {AxiosError, AxiosHeaders} from 'axios';
import {afterEach, beforeEach, describe, expect, it, jest} from '@jest/globals';

jest.mock('../src/utils/toast', () => ({showToast: jest.fn()}));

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

const flush = () => new Promise<void>(resolve => setImmediate(resolve));
/** Lets what runs in the background (nobody waits for Google) finish. */
const settle = async () => {
  for (let turn = 0; turn < 5; turn++) {
    await flush();
  }
};

/** A fresh start of the app. `firebase: false` is a build without the JSON. */
const boot = async ({
  firebase = true,
  notice = '',
  until = '2999-01-01T00:00:00-03:00',
  source = '',
} = {}) => {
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
  mocks.crashlytics.getCrashlytics.mockReturnValue({});
  mocks.analytics.getAnalytics.mockReturnValue({});
  mocks.messaging.getMessaging.mockReturnValue({});
  mocks['remote-config'].getRemoteConfig.mockReturnValue({});
  mocks['remote-config'].getValue.mockImplementation((_config, key) => ({
    getSource: () => source || (notice ? 'remote' : 'static'),
    asString: () => (key === 'notice' ? notice : until),
  }));
  // Everything that talks to the phone resolves, as it does online.
  [
    mocks.crashlytics.deleteUnsentReports,
    mocks.crashlytics.setCrashlyticsCollectionEnabled,
    mocks.analytics.setConsent,
    mocks.analytics.setAnalyticsCollectionEnabled,
    mocks.analytics.resetAnalyticsData,
    mocks.messaging.setAutoInitEnabled,
    mocks.messaging.subscribeToTopic,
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
  await settle();
  return {monitoring, settings, mocks, reactNative};
};

/** Every call that reached a Firebase package, except asking for the apps. */
const firebaseCalls = (mocks: Mocks) =>
  Object.entries(mocks).flatMap(([name, functions]) =>
    Object.entries(functions)
      .filter(([fn, mock]) => fn !== 'getApps' && mock.mock.calls.length > 0)
      .map(([fn]) => `${name}.${fn}`),
  );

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
    await settle();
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

    monitoring.trackEvent('lesson_opened', {
      kind: 'quiz',
      unit: 'loops',
      language: 'Python',
    });
    monitoring.reportError(new Error('broken'), 'test');
    await flush();

    expect(firebaseCalls(mocks)).toEqual([]);
  });
});

describe('usage data', () => {
  it('sends an event only after the switch is on', async () => {
    const {monitoring, mocks} = await boot();

    expect(await monitoring.setSwitch('usageData', true)).toBe('done');
    monitoring.trackEvent('lesson_finished', {
      kind: 'MultipleChoice',
      unit: 'For loops',
      language: 'Python',
    });

    expect(mocks.analytics.setAnalyticsCollectionEnabled).toHaveBeenCalledWith(
      expect.anything(),
      true,
    );
    expect(mocks.analytics.setConsent).toHaveBeenCalledWith(expect.anything(), {
      analytics_storage: true,
      ad_storage: false,
      ad_user_data: false,
      ad_personalization: false,
    });
    expect(mocks.analytics.logEvent).toHaveBeenCalledWith(
      expect.anything(),
      'lesson_finished',
      {kind: 'multiplechoice', unit: 'for_loops', language: 'python'},
    );
  });

  it('off means off: stops, deletes what is unsent, resets the id', async () => {
    const {monitoring, mocks} = await boot();
    await monitoring.setSwitch('usageData', true);
    mocks.analytics.logEvent.mockClear();

    await monitoring.setSwitch('usageData', false);
    await settle();
    monitoring.trackEvent('tutor_conversation_started', {});

    expect(mocks.analytics.logEvent).not.toHaveBeenCalled();
    expect(
      mocks.analytics.setAnalyticsCollectionEnabled,
    ).toHaveBeenLastCalledWith(expect.anything(), false);
    expect(mocks.analytics.setConsent).toHaveBeenLastCalledWith(
      expect.anything(),
      {
        analytics_storage: false,
        ad_storage: false,
        ad_user_data: false,
        ad_personalization: false,
      },
    );
    expect(mocks.analytics.resetAnalyticsData).toHaveBeenCalledTimes(1);
    expect(mocks['remote-config'].reset).toHaveBeenCalledTimes(1);
  });

  it('remembers off after a restart', async () => {
    const first = await boot();
    await first.monitoring.setSwitch('usageData', true);
    await first.monitoring.setSwitch('usageData', false);
    await settle();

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

  it('sends the name and the place of an error, not its message', async () => {
    const {monitoring, mocks} = await boot();
    await monitoring.setSwitch('crashReports', true);

    monitoring.reportError(failed(), 'lesson.answer');
    monitoring.reportError(
      new Error('Ana Souza answered "meu nome é Ana" to What is a loop'),
      'test',
    );
    // A line of the message that looks like a line of the stack.
    monitoring.reportError(new Error('x\n    at ana@example.com'), 'test');
    // A message changed after the error was made: the stack still
    // holds the first one, and where it ends can't be known.
    const changed = new Error('Ana Souza\n    at Ana (souza:1:2)');
    // Node writes the stack when it is first read; Hermes, when made.
    expect(changed.stack).toContain('Ana Souza');
    changed.message = 'something else';
    monitoring.reportError(changed, 'test');
    // A name given after: the stack starts with another name.
    const named = new Error('Ana\n    at Ana (souza:1:2)');
    named.name = 'ana@example.com';
    monitoring.reportError(named, 'test');

    const sent = mocks.crashlytics.recordError.mock.calls.map(
      call => call[1] as Error,
    );
    expect(sent.map(error => error.message)).toEqual([
      'HTTP 500',
      '',
      '',
      '',
      '',
    ]);
    expect(sent[1].name).toBe('Error');
    expect(sent[4].name).toBe('Error');
    // The place in the code is still there.
    expect(sent[1].stack).toMatch(/^Error\n\s+at .*monitoring\.test/);
    expect(sent[4].stack).toMatch(/^Error\n\s+at .*monitoring\.test/);
    expect(sent[3].stack).toBe('Error');
    const everything = JSON.stringify(
      sent.map(error => [error.name, error.message, error.stack]),
    );
    expect(everything).not.toMatch(
      /ana|souza|example\.com|typed-1|loop|last line/i,
    );
  });

  it('sends no name that is not a name from the code', async () => {
    const {monitoring, mocks} = await boot();
    await monitoring.setSwitch('crashReports', true);
    const error = new Error('broken');
    error.name = 'Ana Souza';

    monitoring.reportError(error, 'test');

    const [, sent] = mocks.crashlytics.recordError.mock.calls[0];
    expect(sent.name).toBe('Error');
    expect(sent.stack).not.toContain('Ana');
  });

  it('keeps the message of an engine error, scrubbed', async () => {
    const {monitoring, mocks} = await boot();
    await monitoring.setSwitch('crashReports', true);

    monitoring.reportError(
      new TypeError(
        'Cannot read property \'map\' of ana.souza@example.com at https://api.example.com/users/7?token=abc, phone (92) 99999-1234, said "meu nome é Ana"',
      ),
      'test',
    );

    const sent = mocks.crashlytics.recordError.mock.calls[0][1] as Error;
    expect(sent.message).toBe(
      "Cannot read property 'map' of [email] at [url] phone [number], said [text]",
    );
    expect(sent.stack).not.toMatch(/ana|example\.com|99999|token=/i);
  });

  it('scrubs a very long message quickly', async () => {
    const {monitoring, mocks} = await boot();
    await monitoring.setSwitch('crashReports', true);

    const started = Date.now();
    monitoring.reportError(new TypeError('a'.repeat(50000)), 'test');

    expect(Date.now() - started).toBeLessThan(200);
    const sent = mocks.crashlytics.recordError.mock.calls[0][1] as Error;
    expect(sent.message.length).toBeLessThanOrEqual(200);
  });

  it('does not report being offline, signed out or a lesson that is gone', async () => {
    const {monitoring, mocks} = await boot();
    await monitoring.setSwitch('crashReports', true);

    monitoring.reportError(
      new AxiosError('Network Error', AxiosError.ERR_NETWORK),
      'test',
    );
    const expired = failed();
    expired.response!.status = 401;
    monitoring.reportError(expired, 'test');
    // A lesson that left the course while the student had it open.
    const gone = failed();
    gone.response!.status = 404;
    monitoring.reportError(gone, 'lesson.load');

    expect(mocks.crashlytics.recordError).not.toHaveBeenCalled();
  });

  describe('an unhandled error', () => {
    const dev = (globalThis as any).__DEV__;
    const setDecorator = jest.fn();
    const next = jest.fn();
    const start = async (isDev: boolean) => {
      (globalThis as any).__DEV__ = isDev;
      setDecorator.mockClear();
      next.mockClear();
      ErrorUtils.setGlobalHandler(next);
      const started = await boot();
      return {
        ...started,
        decorate: setDecorator.mock.calls[0]?.[0] as
          | ((data: object) => any)
          | undefined,
      };
    };
    beforeEach(() => {
      // boot() loads the modules again: this stands in for React Native's.
      jest.doMock('react-native/Libraries/Core/ExceptionsManager', () => ({
        __esModule: true,
        default: {unstable_setExceptionDecorator: setDecorator},
      }));
    });
    afterEach(() => {
      (globalThis as any).__DEV__ = dev;
      jest.dontMock('react-native/Libraries/Core/ExceptionsManager');
    });

    // React sends an error made while drawing straight to the exceptions
    // manager, and the global handler ends there too: its decorator is
    // the last stop before native code, where Crashlytics writes it down.
    it('loses its message on the way to native code, also with the switch off', async () => {
      const {decorate} = await start(false);

      const out = decorate!({
        name: 'Error',
        message:
          'Bad ana@example.com\n\nThis error is located at:\n    in Screen',
        originalMessage: 'Bad ana@example.com',
        componentStack: '\n    in Screen',
        stack: [{methodName: 'render', lineNumber: 1}],
        extraData: {said: 'ana@example.com'},
        isFatal: true,
      });

      expect(out.message).toBe('Error');
      expect(out.originalMessage).toBeNull();
      expect(out.extraData).toEqual({});
      expect(out.stack).toEqual([{methodName: 'render', lineNumber: 1}]);
      expect(out.isFatal).toBe(true);
      expect(JSON.stringify(out)).not.toMatch(/ana/);

      const engine = decorate!({
        name: 'TypeError',
        message: 'undefined is not a function, ana@example.com',
        originalMessage: null,
      });
      expect(engine.message).toBe('undefined is not a function, [email]');
    });

    it('keeps its message for a developer', async () => {
      const {decorate} = await start(true);
      expect(decorate).toBeUndefined();
    });

    it('is reported when it does not close the app, and goes on', async () => {
      const {monitoring, mocks} = await start(false);
      const ours = ErrorUtils.getGlobalHandler();
      expect(ours).not.toBe(next);
      // The package's own handler goes on top when it is first used;
      // ours comes back in front of it.
      mocks.crashlytics.getCrashlytics.mockImplementation(() => {
        ErrorUtils.setGlobalHandler(jest.fn());
        return {};
      });
      await monitoring.setSwitch('crashReports', true);
      expect(ErrorUtils.getGlobalHandler()).toBe(ours);

      const error = new Error('Bad ana@example.com');
      ErrorUtils.getGlobalHandler()(error, false);
      ErrorUtils.getGlobalHandler()(error, true);

      expect(mocks.crashlytics.recordError).toHaveBeenCalledTimes(1);
      expect(
        (mocks.crashlytics.recordError.mock.calls[0][1] as Error).message,
      ).toBe('');
      expect(next.mock.calls).toEqual([
        [error, false],
        [error, true],
      ]);
    });
  });

  it('off stops reporting at once and is finished at the next start', async () => {
    const {monitoring, mocks} = await boot();
    await monitoring.setSwitch('crashReports', true);
    mocks.crashlytics.deleteUnsentReports.mockClear();

    await monitoring.setSwitch('crashReports', false);
    await settle();
    monitoring.reportError(new Error('broken'), 'test');

    expect(mocks.crashlytics.recordError).not.toHaveBeenCalled();
    expect(
      mocks.crashlytics.setCrashlyticsCollectionEnabled,
    ).toHaveBeenLastCalledWith(expect.anything(), false);
    expect(mocks.crashlytics.deleteUnsentReports).toHaveBeenCalledTimes(1);

    // Crashlytics only obeys from the next start, and only deletes then.
    const next = await boot();
    expect(next.mocks.crashlytics.deleteUnsentReports).toHaveBeenCalledTimes(1);
    expect(
      next.mocks.crashlytics.setCrashlyticsCollectionEnabled,
    ).toHaveBeenCalledWith(expect.anything(), false);
    next.monitoring.reportError(new Error('broken'), 'test');
    expect(next.mocks.crashlytics.recordError).not.toHaveBeenCalled();

    // Once: the start after that calls nothing.
    expect(firebaseCalls((await boot()).mocks)).toEqual([]);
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

  it('off deletes the token', async () => {
    const {monitoring, mocks, reactNative} = await boot();
    android(reactNative, 34, 'granted');
    await monitoring.setSwitch('notifications', true);

    await monitoring.setSwitch('notifications', false);
    await settle();

    expect(mocks.messaging.deleteToken).toHaveBeenCalledTimes(1);
    expect(mocks.messaging.setAutoInitEnabled).toHaveBeenLastCalledWith(
      expect.anything(),
      false,
    );
    expect(firebaseCalls((await boot()).mocks)).toEqual([]);
  });

  it('a token that could not be deleted is deleted at the next start', async () => {
    const {monitoring, mocks, reactNative} = await boot();
    android(reactNative, 34, 'granted');
    await monitoring.setSwitch('notifications', true);
    mocks.messaging.deleteToken.mockRejectedValue(new Error('offline'));

    expect(await monitoring.setSwitch('notifications', false)).toBe('done');
    await settle();

    const next = await boot();
    expect(next.mocks.messaging.deleteToken).toHaveBeenCalledTimes(1);
    expect(next.mocks.messaging.subscribeToTopic).not.toHaveBeenCalled();
    expect(firebaseCalls((await boot()).mocks)).toEqual([]);
  });

  it('a failed subscription whose clean-up also fails is cleaned at the next start', async () => {
    const {monitoring, mocks, reactNative} = await boot();
    android(reactNative, 34, 'granted');
    mocks.messaging.subscribeToTopic.mockRejectedValue(new Error('offline'));
    mocks.messaging.deleteToken.mockRejectedValue(new Error('offline'));

    expect(await monitoring.setSwitch('notifications', true)).toBe('failed');

    const next = await boot();
    expect(next.mocks.messaging.deleteToken).toHaveBeenCalledTimes(1);
    expect(next.mocks.messaging.setAutoInitEnabled).toHaveBeenLastCalledWith(
      expect.anything(),
      false,
    );
  });

  it('the app closed while it was turning on: the next start cleans up', async () => {
    const {monitoring, mocks, reactNative} = await boot();
    android(reactNative, 34, 'granted');
    // Never answers: the app is closed before it does.
    mocks.messaging.subscribeToTopic.mockReturnValue(new Promise(() => {}));
    monitoring.setSwitch('notifications', true);
    await settle();
    expect(mocks.messaging.setAutoInitEnabled).toHaveBeenCalledWith(
      expect.anything(),
      true,
    );

    const next = await boot();
    expect(next.mocks.messaging.deleteToken).toHaveBeenCalledTimes(1);
    expect(next.mocks.messaging.setAutoInitEnabled).toHaveBeenLastCalledWith(
      expect.anything(),
      false,
    );
    next.monitoring.trackEvent('tutor_conversation_started', {});
    expect(next.mocks.analytics.logEvent).not.toHaveBeenCalled();
  });

  it('a choice that cannot be saved is undone', async () => {
    const {monitoring, mocks} = await boot();
    const setItem = jest.spyOn(storage, 'setItem');
    setItem.mockImplementation(async (_key: unknown, value: unknown) => {
      if (value === 'on') {
        throw new Error('disk full');
      }
    });

    expect(await monitoring.setSwitch('usageData', true)).toBe('failed');

    expect(
      mocks.analytics.setAnalyticsCollectionEnabled,
    ).toHaveBeenLastCalledWith(expect.anything(), false);
    monitoring.trackEvent('tutor_conversation_started', {});
    expect(mocks.analytics.logEvent).not.toHaveBeenCalled();

    // Not even "off" can be saved: nothing is turned on.
    setItem.mockRejectedValue(new Error('disk full'));
    mocks.crashlytics.setCrashlyticsCollectionEnabled.mockClear();
    expect(await monitoring.setSwitch('crashReports', true)).toBe('failed');
    expect(
      mocks.crashlytics.setCrashlyticsCollectionEnabled,
    ).not.toHaveBeenCalled();
  });

  it('signing out while it is still connecting leaves it off', async () => {
    const {monitoring, mocks, reactNative} = await boot();
    android(reactNative, 34, 'granted');
    let connected!: () => void;
    mocks.messaging.subscribeToTopic.mockReturnValue(
      new Promise<void>(resolve => (connected = resolve)),
    );

    const turning = monitoring.setSwitch('notifications', true);
    await settle();
    await monitoring.forgetSwitches();
    connected();

    expect(await turning).toBe('failed');
    expect(mocks.messaging.deleteToken).toHaveBeenCalledTimes(1);
    expect(mocks.messaging.setAutoInitEnabled).toHaveBeenLastCalledWith(
      expect.anything(),
      false,
    );
    expect(firebaseCalls((await boot()).mocks)).toEqual([]);
  });

  it('offline, it answers at once and asks nothing', async () => {
    const {monitoring, mocks, reactNative} = await boot();
    const request = android(reactNative, 34, 'granted');
    const netInfo = require('@react-native-community/netinfo');
    jest.spyOn(netInfo, 'fetch').mockResolvedValue({isConnected: false});

    expect(await monitoring.setSwitch('notifications', true)).toBe('failed');

    expect(request).not.toHaveBeenCalled();
    expect(firebaseCalls(mocks)).toEqual([]);
  });

  it('shows nothing for a message that arrives while the app is open', async () => {
    const {monitoring, mocks, reactNative} = await boot();
    android(reactNative, 34, 'granted');
    const toast = require('../src/utils/toast').showToast as Mock;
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

  const shown = (settings: any) => {
    const React = require('react');
    const renderer = require('react-test-renderer');
    let notice = '';
    const Probe = () => {
      notice = settings.useNotice();
      return null;
    };
    renderer.act(() => {
      renderer.create(React.createElement(Probe));
    });
    return notice;
  };
  const usageOn = async () => {
    const first = await boot();
    await first.monitoring.setSwitch('usageData', true);
  };

  it('a fetched value applies only at the next start', async () => {
    await usageOn();

    // This start applies what the last one fetched, and fetches again.
    const {settings, mocks} = await boot({notice: 'Manutenção hoje.'});
    expect(shown(settings)).toBe('Manutenção hoje.');
    expect(mocks['remote-config'].activate).toHaveBeenCalledTimes(1);
    expect(mocks['remote-config'].fetchConfig).toHaveBeenCalledTimes(1);

    // The fetch brought something new: nothing changes during this run,
    // even if the app asks again.
    mocks['remote-config'].getValue.mockReturnValue({
      getSource: () => 'remote',
      asString: () => 'Outro aviso.',
    });
    await settings.loadSettings();
    expect(shown(settings)).toBe('Manutenção hoje.');
    expect(mocks['remote-config'].activate).toHaveBeenCalledTimes(1);
  });

  it('shows no notice that Firebase did not send', async () => {
    await usageOn();
    // The library answers with a default of its own: it is not a notice.
    const {settings, mocks} = await boot({
      notice: 'Texto padrão',
      source: 'default',
    });
    expect(mocks['remote-config'].activate).toHaveBeenCalledTimes(1);
    expect(shown(settings)).toBe('');
  });

  it.each([
    ['its end has passed', '2020-01-01T14:00:00-03:00'],
    ['it has no end', ''],
    ['its end cannot be read', 'amanhã às 14h'],
    ['its end is not a date and time', '2999'],
    ['its end does not say the time zone', '2999-01-01T14:00:00'],
  ])('hides a notice when %s', async (_why, until) => {
    await usageOn();
    const {settings} = await boot({notice: 'Manutenção até as 14h.', until});
    expect(shown(settings)).toBe('');
  });

  it('keeps the settings while another switch still needs them', async () => {
    const {monitoring, mocks, reactNative} = await boot();
    jest
      .spyOn(reactNative.PermissionsAndroid, 'request')
      .mockResolvedValue('granted');
    await monitoring.setSwitch('usageData', true);
    await monitoring.setSwitch('notifications', true);

    await monitoring.setSwitch('usageData', false);
    await settle();
    expect(mocks['remote-config'].reset).not.toHaveBeenCalled();

    await monitoring.setSwitch('notifications', false);
    await settle();
    expect(mocks['remote-config'].reset).toHaveBeenCalledTimes(1);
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
  const allOn = async () => {
    const started = await boot();
    jest
      .spyOn(started.reactNative.PermissionsAndroid, 'request')
      .mockResolvedValue('granted');
    await started.monitoring.setSwitch('crashReports', true);
    await started.monitoring.setSwitch('usageData', true);
    await started.monitoring.setSwitch('notifications', true);
    return started;
  };

  it('turns every switch off, for the next person on this phone', async () => {
    const {monitoring, mocks} = await allOn();

    await monitoring.forgetSwitches();
    await settle();

    expect(mocks.crashlytics.deleteUnsentReports).toHaveBeenCalledTimes(2);
    expect(mocks.analytics.resetAnalyticsData).toHaveBeenCalledTimes(1);
    expect(mocks.messaging.deleteToken).toHaveBeenCalledTimes(1);
    expect(mocks['remote-config'].reset).toHaveBeenCalled();
    monitoring.trackEvent('tutor_conversation_started', {});
    expect(mocks.analytics.logEvent).not.toHaveBeenCalled();
    // The next start finishes crash reports, and the one after is silent.
    expect(firebaseCalls((await boot()).mocks)).toEqual([
      'crashlytics.getCrashlytics',
      'crashlytics.deleteUnsentReports',
      'crashlytics.setCrashlyticsCollectionEnabled',
    ]);
    expect(firebaseCalls((await boot()).mocks)).toEqual([]);
  });
});

describe('a library of Google that never answers', () => {
  const never = () => new Promise<never>(() => {});
  /** Fails when `work` is still waiting after the background settled. */
  const soon = async <T>(work: Promise<T>): Promise<T> => {
    const waiting = Symbol('waiting');
    const first = await Promise.race([work, settle().then(() => waiting)]);
    if (first === waiting) {
      throw new Error('Still waiting for Google');
    }
    return first as T;
  };

  it('does not hold up signing out or turning off', async () => {
    const {monitoring, mocks, reactNative} = await boot();
    jest
      .spyOn(reactNative.PermissionsAndroid, 'request')
      .mockResolvedValue('granted');
    await monitoring.setSwitch('usageData', true);
    await monitoring.setSwitch('notifications', true);
    mocks.messaging.deleteToken.mockReturnValue(never());
    mocks.analytics.resetAnalyticsData.mockReturnValue(never());

    expect(await soon(monitoring.setSwitch('usageData', false))).toBe('done');
    await soon(monitoring.forgetSwitches());

    monitoring.trackEvent('tutor_conversation_started', {});
    expect(mocks.analytics.logEvent).not.toHaveBeenCalled();
    // Cut short: the next start does it again.
    const next = await boot();
    expect(next.mocks.messaging.deleteToken).toHaveBeenCalledTimes(1);
    expect(next.mocks.analytics.resetAnalyticsData).toHaveBeenCalledTimes(1);
  });

  it('does not hold up the start of the app', async () => {
    const first = await boot();
    await first.monitoring.setSwitch('usageData', true);
    await keep();
    jest.resetModules();
    storage = require('@react-native-async-storage/async-storage').default;
    for (const [key, value] of Object.entries(saved)) {
      await storage.setItem(key, value);
    }
    const app = require('@react-native-firebase/app');
    const analytics = require('@react-native-firebase/analytics');
    const config = require('@react-native-firebase/remote-config');
    app.getApps.mockReturnValue([{}]);
    analytics.setConsent.mockReturnValue(never());
    config.activate.mockResolvedValue(true);
    config.fetchConfig.mockResolvedValue(undefined);
    config.getValue.mockReturnValue({getSource: () => 'static'});
    const monitoring = require('../src/services/monitoring');

    await soon(monitoring.startMonitoring());

    expect(config.activate).toHaveBeenCalledTimes(1);
  });

  /** A call of Google's library that answers when the test says so. */
  const later = () => {
    let answer: () => void = () => {};
    const promise = new Promise<void>(resolve => {
      answer = resolve;
    });
    return {promise, answer};
  };
  const allowed = (reactNative: any) =>
    jest
      .spyOn(reactNative.PermissionsAndroid, 'request')
      .mockResolvedValue('granted');
  /** Turns a switch on and lets the 20 seconds pass, without waiting. */
  const giveUpOn = async (turning: () => Promise<string>) => {
    const timers = jest.spyOn(globalThis, 'setTimeout');
    const turned = turning();
    await settle();
    const wait = timers.mock.calls.find(([, delay]) => delay === 20000);
    (wait![0] as () => void)();
    return turned;
  };

  it('gives up after a while, and the next start cleans up', async () => {
    const {monitoring, mocks, reactNative} = await boot();
    allowed(reactNative);
    mocks.messaging.subscribeToTopic.mockReturnValue(never());

    expect(
      await giveUpOn(() => monitoring.setSwitch('notifications', true)),
    ).toBe('failed');

    const next = await boot();
    expect(next.mocks.messaging.deleteToken).toHaveBeenCalledTimes(1);
  });

  it('that answers after the app gave up is turned off after its last step', async () => {
    const {monitoring, mocks} = await boot();
    const consent = later();
    mocks.analytics.setConsent.mockReturnValueOnce(consent.promise);

    expect(await giveUpOn(() => monitoring.setSwitch('usageData', true))).toBe(
      'failed',
    );
    consent.answer();
    await settle();

    const collection = mocks.analytics.setAnalyticsCollectionEnabled;
    expect(collection.mock.calls.map(([, on]) => on)).toEqual([true, false]);
    expect(mocks.analytics.resetAnalyticsData).toHaveBeenCalledTimes(1);
    monitoring.trackEvent('tutor_conversation_started', {});
    expect(mocks.analytics.logEvent).not.toHaveBeenCalled();
    expect(firebaseCalls((await boot()).mocks)).toEqual([]);
  });

  it('a session that ends while Android asks leaves the switch off', async () => {
    const {monitoring, mocks, reactNative} = await boot();
    const question = later();
    Object.defineProperty(reactNative.Platform, 'OS', {value: 'android'});
    Object.defineProperty(reactNative.Platform, 'Version', {value: 34});
    jest
      .spyOn(reactNative.PermissionsAndroid, 'request')
      .mockReturnValue(question.promise.then(() => 'granted') as never);

    const turning = monitoring.setSwitch('notifications', true);
    await settle();
    await monitoring.forgetSwitches();
    question.answer();

    expect(await turning).toBe('failed');
    expect(mocks.messaging.subscribeToTopic).not.toHaveBeenCalled();
    expect(firebaseCalls((await boot()).mocks)).toEqual([]);
  });

  it('a session that ends while the choice is saved leaves it off', async () => {
    const {monitoring, mocks} = await boot();
    const write = storage.setItem;
    const saving = jest.spyOn(storage, 'setItem');
    saving.mockImplementation((async (key: string, value: string) => {
      await write(key, value);
      if (value === 'on') {
        await monitoring.forgetSwitches();
      }
    }) as never);

    expect(await monitoring.setSwitch('usageData', true)).toBe('failed');
    saving.mockRestore();

    expect(mocks.analytics.resetAnalyticsData).toHaveBeenCalledTimes(1);
    expect(firebaseCalls((await boot()).mocks)).toEqual([]);
  });

  it('and if that clean-up fails, the next start does it', async () => {
    const {monitoring, mocks} = await boot();
    mocks.analytics.resetAnalyticsData.mockRejectedValue(new Error('busy'));
    const write = storage.setItem;
    const saving = jest.spyOn(storage, 'setItem');
    saving.mockImplementation((async (key: string, value: string) => {
      await write(key, value);
      if (value === 'on') {
        await monitoring.forgetSwitches();
      }
    }) as never);
    await monitoring.setSwitch('usageData', true);
    saving.mockRestore();

    const next = await boot();
    expect(next.mocks.analytics.resetAnalyticsData).toHaveBeenCalledTimes(1);
    next.monitoring.trackEvent('tutor_conversation_started', {});
    expect(next.mocks.analytics.logEvent).not.toHaveBeenCalled();
  });

  it('on again before off was even saved stays on', async () => {
    const {monitoring, mocks} = await boot();
    await monitoring.setSwitch('usageData', true);
    const write = storage.setItem;
    const slow = later();
    const saving = jest.spyOn(storage, 'setItem');
    saving.mockImplementationOnce((async (key: string, value: string) => {
      await write(key, value);
      await slow.promise;
    }) as never);

    const off = monitoring.setSwitch('usageData', false);
    await settle();
    expect(await monitoring.setSwitch('usageData', true)).toBe('done');
    slow.answer();
    await off;
    await settle();

    expect(mocks.analytics.resetAnalyticsData).not.toHaveBeenCalled();
    monitoring.trackEvent('tutor_conversation_started', {});
    expect(mocks.analytics.logEvent).toHaveBeenCalledTimes(1);
  });

  it('off and on again, closed while turning on: the next start cleans up', async () => {
    const {monitoring, mocks} = await boot();
    await monitoring.setSwitch('usageData', true);
    const reset = later();
    mocks.analytics.resetAnalyticsData.mockReturnValueOnce(reset.promise);
    await monitoring.setSwitch('usageData', false);
    await settle();
    mocks.analytics.setConsent.mockReturnValue(never());
    monitoring.setSwitch('usageData', true);
    reset.answer();
    await settle();

    const next = await boot();
    expect(next.mocks.analytics.resetAnalyticsData).toHaveBeenCalledTimes(1);
  });

  it('a slow turning off never undoes a later turning on', async () => {
    const {monitoring, mocks, reactNative} = await boot();
    allowed(reactNative);
    await monitoring.setSwitch('notifications', true);
    const calls: string[] = [];
    const deleting = later();
    mocks.messaging.deleteToken.mockImplementationOnce(() =>
      deleting.promise.then(() => {
        calls.push('deleted');
      }),
    );
    mocks.messaging.subscribeToTopic.mockImplementationOnce(async () => {
      calls.push('subscribed');
    });
    await monitoring.setSwitch('notifications', false);
    await settle();

    const turning = monitoring.setSwitch('notifications', true);
    await settle();
    deleting.answer();

    expect(await turning).toBe('done');
    expect(calls).toEqual(['deleted', 'subscribed']);
  });

  it('a second tap while it turns on changes nothing', async () => {
    const {monitoring, mocks} = await boot();

    expect(
      await Promise.all([
        monitoring.setSwitch('usageData', true),
        monitoring.setSwitch('usageData', true),
      ]),
    ).toEqual(['done', 'done']);

    expect(
      mocks.analytics.setAnalyticsCollectionEnabled.mock.calls,
    ).toHaveLength(1);
    expect(mocks.analytics.resetAnalyticsData).not.toHaveBeenCalled();
  });
});
