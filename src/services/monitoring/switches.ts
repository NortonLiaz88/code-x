import {useEffect, useState} from 'react';
import {PermissionsAndroid, Platform} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import {
  getAnalytics,
  resetAnalyticsData,
  setAnalyticsCollectionEnabled,
  setConsent,
} from '@react-native-firebase/analytics';
import {
  deleteUnsentReports,
  setCrashlyticsCollectionEnabled,
} from '@react-native-firebase/crashlytics';
import {
  deleteToken,
  getMessaging,
  setAutoInitEnabled,
  setBackgroundMessageHandler,
  subscribeToTopic,
} from '@react-native-firebase/messaging';

import {ENVIRONMENT} from '../../config/environment';
import {hasFirebase} from './firebase';
import {crashlytics} from './report';
import {clearSettings} from './settings';

/**
 * What the student may allow, each with its own switch in Conta. All are
 * off until the student turns them on, and they belong to this phone.
 */
export type MonitoringSwitch = 'crashReports' | 'usageData' | 'notifications';

/** What turning a switch did. */
export type SwitchResult =
  | 'done'
  /** Android refused the notification permission: the switch stays off. */
  | 'refused'
  /** Turning on failed, for example offline: the switch stays off. */
  | 'failed';

const SWITCHES: MonitoringSwitch[] = [
  'crashReports',
  'usageData',
  'notifications',
];

const STORAGE_KEYS: Record<MonitoringSwitch, string> = {
  crashReports: 'codex.monitoring.crashReports',
  usageData: 'codex.monitoring.usageData',
  notifications: 'codex.monitoring.notifications',
};

/**
 * The one topic every phone with the switch on listens to. Staging has its
 * own, so a test never reaches a student.
 */
export const NEWS_TOPIC = ENVIRONMENT === 'staging' ? 'news-staging' : 'news';

const POST_NOTIFICATIONS = 'android.permission.POST_NOTIFICATIONS';

/** How long a student waits for Google's libraries before the app gives up. */
export const ANSWER_TIMEOUT_MS = 20000;

const state: Record<MonitoringSwitch, boolean> = {
  crashReports: false,
  usageData: false,
  notifications: false,
};
let loaded: Promise<void> | null = null;
// Grows with each sign-out: a switch that was still turning on when the
// student signed out must not end up on for the next person.
let signOuts = 0;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach(listener => listener());

/** Whether the student turned a switch on. False until they are read. */
export const isOn = (name: MonitoringSwitch): boolean => state[name];

/** Fails instead of waiting for ever for a library that doesn't answer. */
const inTime = <T>(work: Promise<T>): Promise<T> =>
  new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error('No answer')),
      ANSWER_TIMEOUT_MS,
    );
    work.then(resolve, reject).finally(() => clearTimeout(timer));
  });

// What is done to one switch happens in the order it was asked for, and
// each waits for the real end of the one before, so a slow turning off can't
// undo a turning on that came after it. If Google never answers, the rest
// is done at the next start.
const turns: Record<MonitoringSwitch, Promise<unknown>> = {
  crashReports: Promise.resolve(),
  usageData: Promise.resolve(),
  notifications: Promise.resolve(),
};
const inTurn = <T>(
  name: MonitoringSwitch,
  work: () => Promise<T>,
): Promise<T> => {
  const turn = turns[name].then(work, work);
  turns[name] = turn.catch(() => {});
  return turn;
};

const save = (name: MonitoringSwitch, value: 'on' | 'off') =>
  AsyncStorage.setItem(STORAGE_KEYS[name], value);
const unsave = (name: MonitoringSwitch) =>
  AsyncStorage.removeItem(STORAGE_KEYS[name]);

const analyticsConsent = (on: boolean) => ({
  analytics_storage: on,
  // Never: the app has no ads.
  ad_storage: false,
  ad_user_data: false,
  ad_personalization: false,
});

/** Android asks for this permission since version 13 (API 33). */
const allowNotifications = async (): Promise<boolean> => {
  if (Platform.OS !== 'android' || Number(Platform.Version) < 33) {
    return true;
  }
  const answer = await PermissionsAndroid.request(POST_NOTIFICATIONS as never);
  return answer === PermissionsAndroid.RESULTS.GRANTED;
};

const isOffline = async () => {
  try {
    return (await NetInfo.fetch()).isConnected === false;
  } catch {
    return false;
  }
};

/**
 * A notification that arrives while the app is closed is drawn by
 * Android, in the quiet channel. The app has nothing to do with it, and
 * one that arrives while the app is open is not shown at all: no
 * listener is registered for it.
 */
const ignoreBackgroundMessages = () =>
  setBackgroundMessageHandler(getMessaging(), async () => {});

/** Turning each switch on. `atStart` repeats a choice made earlier. */
const turnOn: Record<MonitoringSwitch, (atStart: boolean) => Promise<void>> = {
  crashReports: async atStart => {
    if (!atStart) {
      // Written before the student said yes: never sent.
      await deleteUnsentReports(crashlytics());
    }
    await setCrashlyticsCollectionEnabled(crashlytics(), true);
  },
  usageData: async () => {
    const analytics = getAnalytics();
    await setConsent(analytics, analyticsConsent(true));
    await setAnalyticsCollectionEnabled(analytics, true);
  },
  notifications: async atStart => {
    ignoreBackgroundMessages();
    if (atStart) {
      // The phone is already subscribed.
      return;
    }
    const messaging = getMessaging();
    await setAutoInitEnabled(messaging, true);
    await subscribeToTopic(messaging, NEWS_TOPIC);
  },
};

/**
 * Turning each switch off: stop, and delete what is on the phone and not
 * sent yet.
 *
 * Crash reports are different: Crashlytics reads its on/off only when
 * the app starts, and deletes unsent reports only while it is off. So
 * this is repeated at the next start, which is when it takes full
 * effect (see `finishOff`).
 */
const turnOff: Record<MonitoringSwitch, () => Promise<void>> = {
  crashReports: async () => {
    await setCrashlyticsCollectionEnabled(crashlytics(), false);
    await deleteUnsentReports(crashlytics());
  },
  usageData: async () => {
    const analytics = getAnalytics();
    await setAnalyticsCollectionEnabled(analytics, false);
    await setConsent(analytics, analyticsConsent(false));
    // Deletes the events not sent yet and the app's Analytics id.
    await resetAnalyticsData(analytics);
  },
  notifications: async () => {
    const messaging = getMessaging();
    await setAutoInitEnabled(messaging, false);
    // Without its token the phone can't be reached, on any topic.
    await deleteToken(messaging);
  },
};

/**
 * Finishes a turning off, in the background: nobody waits for Google.
 * The switch is saved as `off` until this worked, so a clean-up cut
 * short (offline, the app closed, no answer) is repeated at the next
 * start. For crash reports it is always repeated at the next start.
 */
const finishOff = (name: MonitoringSwitch, atStart = false) => {
  inTurn(name, async () => {
    if (state[name]) {
      return;
    }
    await turnOff[name]();
    if (name !== 'crashReports' && !state.usageData && !state.notifications) {
      // The settings from Firebase need one of these two switches.
      await clearSettings();
    }
    if (name !== 'crashReports' || atStart) {
      await unsave(name);
    }
  }).catch(() => {
    // Still `off` in storage: the next start tries again.
  });
};

/**
 * Reads the saved switches once, at start-up. A switch that is on is
 * turned on again, and one whose turning off didn't finish is finished
 * now, both in the background. A phone where no switch was ever touched
 * calls nothing.
 */
export function loadSwitches(): Promise<void> {
  loaded ??= (async () => {
    if (!hasFirebase()) {
      return;
    }
    await Promise.all(
      SWITCHES.map(async name => {
        let saved: string | null;
        try {
          saved = await AsyncStorage.getItem(STORAGE_KEYS[name]);
        } catch {
          // Unknown is treated as off, and cleaned up.
          saved = 'off';
        }
        if (saved === 'on') {
          state[name] = true;
          inTurn(name, () => turnOn[name](true)).catch(() => {});
        } else if (saved === 'off') {
          finishOff(name, true);
        }
      }),
    );
    // Screens start from "all off": they hear only about what is on.
    if (SWITCHES.some(isOn)) {
      notify();
    }
  })();
  return loaded;
}

/**
 * Flips one switch and saves it.
 *
 * Turning off counts at once and never waits for Google. Turning on can
 * be refused or fail, and then the switch stays off. It is saved as
 * `off` before anything is turned on, so the app closing in the middle
 * leaves something the next start cleans up.
 */
export async function setSwitch(
  name: MonitoringSwitch,
  on: boolean,
): Promise<SwitchResult> {
  // Read before anything else: the session can end while Android is still
  // asking for the permission.
  const signedOut = signOuts;
  let gaveUp = false;
  const unwanted = () => gaveUp || signedOut !== signOuts;
  await loadSwitches();
  if (!hasFirebase()) {
    return 'failed';
  }
  if (!on) {
    state[name] = false;
    notify();
    await save(name, 'off').catch(() => {});
    finishOff(name);
    return 'done';
  }
  if (name === 'notifications') {
    if (await isOffline()) {
      return 'failed';
    }
    if (!(await allowNotifications())) {
      return 'refused';
    }
  }
  const work = inTurn<SwitchResult>(name, async () => {
    if (unwanted()) {
      return 'failed';
    }
    if (state[name]) {
      // A second tap, while the first was still turning it on.
      return 'done';
    }
    try {
      await save(name, 'off');
    } catch {
      // Nowhere to remember it: better not to start.
      return 'failed';
    }
    try {
      await turnOn[name](false);
      if (!unwanted()) {
        await save(name, 'on');
      }
      if (unwanted()) {
        throw new Error('Not wanted any more');
      }
    } catch {
      state[name] = false;
      try {
        await save(name, 'off');
        await turnOff[name]();
        if (name !== 'crashReports') {
          await unsave(name);
        }
      } catch {
        // Still `off` in storage: the next start tries again.
      }
      return 'failed';
    }
    state[name] = true;
    notify();
    return 'done';
  });
  // Only the answer to the student has a limit. The library may still
  // answer later, and then this turn cleans up after itself before the next
  // one starts.
  return inTime(work).catch(() => {
    gaveUp = true;
    return 'failed' as const;
  });
}

/**
 * Turns every switch off, as when the student signs out or deletes the
 * account: the next person on this phone starts with all of them off.
 * It doesn't wait for Google either.
 */
export async function forgetSwitches(): Promise<void> {
  signOuts += 1;
  await loadSwitches();
  for (const name of SWITCHES) {
    if (state[name]) {
      await setSwitch(name, false);
    }
  }
}

/** The switches, kept up to date, for the Conta screen. */
export function useSwitches() {
  const [switches, setSwitches] = useState(() => ({...state}));

  useEffect(() => {
    let active = true;
    const sync = () => active && setSwitches({...state});
    listeners.add(sync);
    loadSwitches();
    return () => {
      active = false;
      listeners.delete(sync);
    };
  }, []);

  return switches;
}
