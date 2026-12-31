import {getAnalytics, logEvent} from '@react-native-firebase/analytics';

import {eventValue, UsageEvent, UsageEvents} from './events';
import {hasFirebase} from './firebase';
import {watchUnhandledErrors} from './report';
import {loadSettings} from './settings';
import {isOn, loadSwitches} from './switches';

/**
 * The only door to Firebase: nothing outside this folder imports a
 * @react-native-firebase package (ESLint checks it). See docs/firebase.md
 * for what is sent, what never is, and the rules.
 */
export {hasFirebase} from './firebase';
export {reportError} from './report';
export {useSettings} from './settings';
export {forgetSwitches, setSwitch, useSwitches} from './switches';
export type {MonitoringSwitch, SwitchResult} from './switches';

/**
 * Call once when the app starts. Without Firebase in the build it does
 * nothing. With it, the saved switches are applied, and the settings
 * are loaded only when one of the two switches that need them is on.
 */
export async function startMonitoring(): Promise<void> {
  if (!hasFirebase()) {
    return;
  }
  try {
    watchUnhandledErrors();
    await loadSwitches();
    if (isOn('usageData') || isOn('notifications')) {
      await loadSettings();
    }
  } catch {
    // The app starts the same when Firebase doesn't.
  }
}

/** Sends one usage event, when the student allowed usage data. */
export function trackEvent<Name extends UsageEvent>(
  name: Name,
  params: UsageEvents[Name],
): void {
  if (!hasFirebase() || !isOn('usageData')) {
    return;
  }
  try {
    const values = Object.fromEntries(
      Object.entries(params).map(([key, value]) => [key, eventValue(value)]),
    );
    logEvent(getAnalytics(), name as string, values);
  } catch {
    // An event is never worth an error on screen.
  }
}
