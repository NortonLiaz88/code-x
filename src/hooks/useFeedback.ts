import {useEffect, useState} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

/** The moments the app may answer with a sound or a vibration. */
export type FeedbackEvent =
  | 'messageSent'
  | 'messageReceived'
  | 'correct'
  | 'wrong'
  /** The student asked to see the right answer: not a success, not an error. */
  | 'answerShown'
  /** A tap that chooses an option or moves a word in a lesson. */
  | 'selected'
  | 'activityDone'
  | 'loaded';

/** Each effect has its own switch in Account. */
export type FeedbackChannel = 'sound' | 'haptics';

export type FeedbackPreferences = {
  soundEffects?: boolean;
  hapticFeedback?: boolean;
};

type Player = (event: FeedbackEvent) => void;

const STORAGE_KEYS: Record<FeedbackChannel, string> = {
  sound: 'codex.feedback.sound',
  haptics: 'codex.feedback.haptics',
};

// On until the student says otherwise, like the profile's defaults.
const enabled: Record<FeedbackChannel, boolean> = {sound: true, haptics: true};
// Filled in by the sound and haptics players; nothing plays until then.
const players: Partial<Record<FeedbackChannel, Player>> = {};
// Switches the profile or the student set since start-up; the saved copy
// read at start-up must not undo them.
const settled = new Set<FeedbackChannel>();
let stored: Promise<void> | null = null;
const listeners = new Set<() => void>();

const notify = () => listeners.forEach(listener => listener());

const snapshot = () => ({
  soundEffects: enabled.sound,
  hapticFeedback: enabled.haptics,
});

function setChannel(channel: FeedbackChannel, value: boolean | undefined) {
  if (typeof value !== 'boolean') {
    return false;
  }
  settled.add(channel);
  AsyncStorage.setItem(STORAGE_KEYS[channel], value ? 'on' : 'off').catch(
    () => {},
  );
  if (enabled[channel] === value) {
    return false;
  }
  enabled[channel] = value;
  return true;
}

/**
 * Reads the saved switches once, so an effect switched off stays off from
 * the first screen after a restart, before the profile loads.
 */
export function loadFeedbackPreferences() {
  stored ??= Promise.all(
    (Object.keys(STORAGE_KEYS) as FeedbackChannel[]).map(async channel => {
      const value = await AsyncStorage.getItem(STORAGE_KEYS[channel]);
      if ((value === 'on' || value === 'off') && !settled.has(channel)) {
        enabled[channel] = value === 'on';
      }
    }),
  )
    .then(notify)
    .catch(() => {});
  return stored;
}

/**
 * Applies the Sound effects and Haptics switches from the profile or the
 * Account screen. A missing value leaves that switch as it was.
 */
export function setFeedbackPreferences(preferences: FeedbackPreferences) {
  const soundChanged = setChannel('sound', preferences.soundEffects);
  const hapticsChanged = setChannel('haptics', preferences.hapticFeedback);
  if (soundChanged || hapticsChanged) {
    notify();
  }
}

/** Plugs in what plays a channel. Returns a function that unplugs it. */
export function registerFeedbackPlayer(
  channel: FeedbackChannel,
  player: Player,
) {
  players[channel] = player;
  return () => {
    if (players[channel] === player) {
      delete players[channel];
    }
  };
}

/**
 * Plays the effects for a moment, each only when its switch is on. A
 * player that fails stays silent instead of breaking the screen.
 */
export function feedback(event: FeedbackEvent) {
  (Object.keys(enabled) as FeedbackChannel[]).forEach(channel => {
    if (!enabled[channel]) {
      return;
    }
    try {
      players[channel]?.(event);
    } catch {
      // A missing sound or vibrator is not the student's problem.
    }
  });
}

/** The current switches, kept up to date, and the feedback() gate. */
export function useFeedback() {
  const [preferences, setPreferences] = useState(snapshot);

  useEffect(() => {
    let active = true;
    const sync = () => active && setPreferences(snapshot());
    listeners.add(sync);
    loadFeedbackPreferences().then(sync);
    return () => {
      active = false;
      listeners.delete(sync);
    };
  }, []);

  return {...preferences, feedback};
}
