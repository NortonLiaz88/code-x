import {isAxiosError} from 'axios';
import {getCrashlytics, recordError} from '@react-native-firebase/crashlytics';
// React Native has no public way in to its exceptions manager.
// eslint-disable-next-line @react-native/no-deep-imports
import ExceptionsManager from 'react-native/Libraries/Core/ExceptionsManager';

import {ConnectionError} from '../../models/connection-error';
import {hasFirebase} from './firebase';
import {safeError, safeMessage, scrub} from './sanitize';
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

// Not a fault of the app: the phone is offline, the session ended, or
// the lesson left the course.
const expected = (error: unknown) =>
  error instanceof ConnectionError ||
  (isAxiosError(error) &&
    (!error.response || [401, 404].includes(error.response.status)));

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
 * Makes every unhandled error safe before it leaves JavaScript. One
 * that closes the app is written down by Crashlytics itself, with the
 * message it is given, also before the switches are read.
 *
 * There are two ways out. An error in an event or a timer goes through
 * the global handler; one that doesn't close the app is reported there
 * like any other failure. An error while a screen is drawn goes
 * straight from React to the exceptions manager. Both end in the
 * manager's decorator, which is where the message is replaced. A
 * developer keeps the real message on the red screen.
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
    next(error, isFatal);
  };
  ErrorUtils.setGlobalHandler(handler);
  if (!__DEV__) {
    ExceptionsManager.unstable_setExceptionDecorator(data => ({
      ...data,
      message:
        safeMessage(data.name, data.originalMessage ?? data.message) ||
        scrub(String(data.name ?? 'Error')),
      originalMessage: null,
      extraData: {},
    }));
  }
}
