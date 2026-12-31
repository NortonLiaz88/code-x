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
 *
 * `notice_until`: when the notice stops being true, as an ISO date and
 * time (`2027-01-12T14:00:00-03:00`). A phone shows today what it
 * fetched the last time it started, which can be days ago, so a notice
 * without an end, or with one that can't be read, is not shown.
 */
export const DEFAULT_SETTINGS = {
  notice: '',
  notice_until: '',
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

// With its offset: without one, each phone would read its own time zone.
const ISO_DATE_TIME =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(Z|[+-]\d{2}:\d{2})$/;

/** The notice to show at `now`: none once its end has passed. */
export const noticeAt = (current: Settings, now: number): string => {
  const until = ISO_DATE_TIME.test(current.notice_until)
    ? Date.parse(current.notice_until)
    : NaN;
  return now <= until ? current.notice : '';
};

// This run's settings. Set once, at start-up, and never again: nothing
// new appears on screen while a student uses the app.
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
    // A value Firebase didn't send is the one in the code.
    const remote = (key: keyof Settings) => {
      const value = getValue(remoteConfig, key);
      return value.getSource() === 'remote'
        ? value.asString().trim()
        : DEFAULT_SETTINGS[key];
    };
    settings = {
      notice: plainNotice(remote('notice')),
      notice_until: remote('notice_until'),
    };
    listeners.forEach(listener => listener());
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

/**
 * The notice of this run, for Início: empty when there is none or its
 * end has passed. It arrives once, shortly after start-up.
 */
export function useNotice(): string {
  const [current, setCurrent] = useState(settings);

  useEffect(() => {
    const sync = () => setCurrent(settings);
    listeners.add(sync);
    sync();
    return () => {
      listeners.delete(sync);
    };
  }, []);

  return noticeAt(current, Date.now());
}
