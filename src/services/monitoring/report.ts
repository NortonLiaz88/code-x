import {isAxiosError} from 'axios';
import {getCrashlytics, recordError} from '@react-native-firebase/crashlytics';

import {ConnectionError} from '../../models/connection-error';
import {hasFirebase} from './firebase';
import {safeError} from './sanitize';
import {isOn} from './switches';

type Handler = (error: unknown, isFatal?: boolean) => void;

let handler: Handler | null = null;

/**
 * Crashlytics, for this folder only. The package puts its own handler
 * for unhandled errors in front of ours the first time it is used, and
 * that one sends messages as they are; ours goes back on top each time.
 */
export const crashlytics = () => {
  const instance = getCrashlytics();
  if (handler) {
    ErrorUtils.setGlobalHandler(handler);
  }
  return instance;
};

// Not a fault of the app: the phone is offline, or the session ended.
const expected = (error: unknown) =>
  error instanceof ConnectionError ||
  (isAxiosError(error) && (!error.response || error.response.status === 401));

/**
 * Reports a failure the app recovered from, when the student allowed
 * crash reports. `where` is a name from the code, such as `lesson.load`.
 * Only the kind of error and its place in the code are sent.
 */
export function reportError(error: unknown, where: string): void {
  if (!hasFirebase() || !isOn('crashReports') || expected(error)) {
    return;
  }
  try {
    recordError(crashlytics(), safeError(error), where);
  } catch {
    // Reporting must never be what breaks the screen.
  }
}

/**
 * Stands in front of React Native's handler for unhandled errors. One
 * that closes the app is written down by Crashlytics itself, with the
 * message it is given, so the message is scrubbed here first, also
 * before the switches are read. One that doesn't close the app is
 * reported like any other failure.
 */
export function watchUnhandledErrors(): void {
  if (handler || !hasFirebase()) {
    return;
  }
  const next = ErrorUtils.getGlobalHandler();
  handler = (error, isFatal) => {
    if (!isFatal) {
      reportError(error, 'unhandled');
    }
    // A developer keeps the real message on the red screen.
    next(__DEV__ ? error : safeError(error), isFatal);
  };
  ErrorUtils.setGlobalHandler(handler);
}
