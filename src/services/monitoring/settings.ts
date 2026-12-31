import {useEffect, useState} from 'react';
import {
  activate,
  fetchConfig,
  getRemoteConfig,
  getValue,
  reset,
} from '@react-native-firebase/remote-config';

import {hasFirebase} from './firebase';

/**
 * What the team can change from the Firebase console without a new
 * version of the app, with the value the app uses until then.
 *
 * `notice`: one short line on Início, for when a service is down for
 * maintenance. Empty means no line.
 */
export const DEFAULT_SETTINGS = {
  notice: '',
};

export type Settings = typeof DEFAULT_SETTINGS;

const NOTICE_MAX_LENGTH = 140;

/** Plain text on one line, short: no tags, no line breaks. */
export const plainNotice = (value: string): string =>
  value
    .replace(/<[^>]*>/g, ' ')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, NOTICE_MAX_LENGTH);

// This run's settings. Set once, at start-up, and never again: nothing
// changes on screen while a student uses the app.
let settings: Settings = DEFAULT_SETTINGS;
let started = false;
const listeners = new Set<() => void>();

/**
 * Applies what the last run fetched, then fetches for the next run in
 * the background. Call once, at start-up, and only when the student
 * turned on usage data or notices: a fetch tells Firebase that this
 * installation of the app exists.
 */
export async function loadSettings(): Promise<void> {
  if (started || !hasFirebase()) {
    return;
  }
  started = true;
  try {
    const remoteConfig = getRemoteConfig();
    await activate(remoteConfig);
    const notice = getValue(remoteConfig, 'notice');
    if (notice.getSource() === 'remote') {
      settings = {notice: plainNotice(notice.asString())};
      listeners.forEach(listener => listener());
    }
    // Not awaited and not applied: it is for the next start.
    fetchConfig(remoteConfig).catch(() => {});
  } catch {
    // The values in the code stay.
  }
}

/** Deletes what was fetched. This run keeps the settings it started with. */
export async function clearSettings(): Promise<void> {
  if (hasFirebase()) {
    await reset(getRemoteConfig());
  }
}

/** This run's settings. They arrive once, shortly after start-up. */
export function useSettings(): Settings {
  const [current, setCurrent] = useState(settings);

  useEffect(() => {
    const sync = () => setCurrent(settings);
    listeners.add(sync);
    sync();
    return () => {
      listeners.delete(sync);
    };
  }, []);

  return current;
}
