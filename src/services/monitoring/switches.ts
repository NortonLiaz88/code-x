import {useEffect, useState} from 'react';
import {PermissionsAndroid, Platform} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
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
  unsubscribeFromTopic,
} from '@react-native-firebase/messaging';
import {getPerformance} from '@react-native-firebase/perf';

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

/** The one topic every phone with the switch on listens to. */
export const NEWS_TOPIC = 'news';

const POST_NOTIFICATIONS = 'android.permission.POST_NOTIFICATIONS';

class PermissionRefused extends Error {}

const state: Record<MonitoringSwitch, boolean> = {
  crashReports: false,
  usageData: false,
  notifications: false,
};
let loaded: Promise<void> | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach(listener => listener());

/** Whether the student turned a switch on. False until they are read. */
export const isOn = (name: MonitoringSwitch): boolean => state[name];

const analyticsConsent = (on: boolean) => ({
  analytics_storage: on,
  // Never: the app has no ads.
  ad_storage: false,
  ad_user_data: false,
  ad_personalization: false,
});

/** Android asks for this permission since version 13 (API 33). */
const allowNotifications = async () => {
  if (Platform.OS !== 'android' || Number(Platform.Version) < 33) {
    return;
  }
  const answer = await PermissionsAndroid.request(POST_NOTIFICATIONS as never);
  if (answer !== PermissionsAndroid.RESULTS.GRANTED) {
    throw new PermissionRefused();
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
    getPerformance().dataCollectionEnabled = true;
  },
  notifications: async atStart => {
    ignoreBackgroundMessages();
    if (atStart) {
      // The phone is already subscribed.
      return;
    }
    await allowNotifications();
    const messaging = getMessaging();
    await setAutoInitEnabled(messaging, true);
    await subscribeToTopic(messaging, NEWS_TOPIC);
  },
};

/**
 * Turning each switch off: stop, delete what is on the phone and not
 * sent yet, and reset the ids.
 */
const turnOff: Record<MonitoringSwitch, () => Promise<void>> = {
  crashReports: async () => {
    await setCrashlyticsCollectionEnabled(crashlytics(), false);
    await deleteUnsentReports(crashlytics());
  },
  usageData: async () => {
    const analytics = getAnalytics();
    await setAnalyticsCollectionEnabled(analytics, false);
    getPerformance().dataCollectionEnabled = false;
    await setConsent(analytics, analyticsConsent(false));
    // Deletes the events not sent yet and the app's Analytics id.
    await resetAnalyticsData(analytics);
  },
  notifications: async () => {
    const messaging = getMessaging();
    await setAutoInitEnabled(messaging, false);
    try {
      await unsubscribeFromTopic(messaging, NEWS_TOPIC);
    } catch {
      // Offline. Deleting the token ends the subscription too.
    }
    await deleteToken(messaging);
  },
};

/** The settings from Firebase need one of these two to be fetched. */
const clearSettingsIfUnused = async () => {
  if (!state.usageData && !state.notifications) {
    await clearSettings();
  }
};

/**
 * Reads the saved switches once, at start-up, and applies them: a switch
 * that is on is turned on again, and one whose turning off didn't finish
 * (the phone was offline) is finished now. A phone where no switch was
 * ever touched calls nothing.
 */
export function loadSwitches(): Promise<void> {
  loaded ??= Promise.all(
    SWITCHES.map(async name => {
      if (!hasFirebase()) {
        return;
      }
      const saved = await AsyncStorage.getItem(STORAGE_KEYS[name]);
      if (saved === 'on') {
        state[name] = true;
        await turnOn[name](true);
      } else if (saved === 'off') {
        await turnOff[name]();
        await AsyncStorage.removeItem(STORAGE_KEYS[name]);
      }
    }),
  )
    .then(
      () => {},
      () => {},
    )
    // Screens start from "all off": they hear only about what is on.
    .then(() => {
      if (SWITCHES.some(isOn)) {
        notify();
      }
    });
  return loaded;
}

/**
 * Flips one switch, at once, and saves it. Turning on can be refused or
 * fail, and then the switch stays off. Turning off always counts: if the
 * clean-up can't finish now, it is finished at the next start.
 */
export async function setSwitch(
  name: MonitoringSwitch,
  on: boolean,
): Promise<SwitchResult> {
  await loadSwitches();
  if (!hasFirebase()) {
    return 'failed';
  }
  if (on) {
    try {
      await turnOn[name](false);
    } catch (err) {
      if (err instanceof PermissionRefused) {
        // Asked before anything else: there is nothing to undo.
        return 'refused';
      }
      await turnOff[name]().catch(() => {});
      return 'failed';
    }
    state[name] = true;
    notify();
    await AsyncStorage.setItem(STORAGE_KEYS[name], 'on');
    return 'done';
  }
  state[name] = false;
  notify();
  // Saved as `off` first, so a clean-up cut short is repeated at start.
  await AsyncStorage.setItem(STORAGE_KEYS[name], 'off');
  try {
    await turnOff[name]();
    await clearSettingsIfUnused();
    await AsyncStorage.removeItem(STORAGE_KEYS[name]);
  } catch {
    // Stays `off` in storage: loadSwitches() tries again.
  }
  return 'done';
}

/**
 * Turns every switch off, as when the student signs out or deletes the
 * account: the next person on this phone starts with all of them off.
 */
export async function forgetSwitches(): Promise<void> {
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
