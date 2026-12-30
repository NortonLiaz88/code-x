import {Platform, Vibration} from 'react-native';

import {FeedbackEvent, registerFeedbackPlayer} from '../../hooks/useFeedback';

/**
 * Short, soft pulses, the same for each moment every time. Android
 * patterns alternate wait and vibrate, in milliseconds. A wrong answer is
 * two light taps, never a long buzz. Choosing in a lesson is the lightest
 * tap, since it can happen many times in a row. Loading has no vibration.
 */
export const HAPTIC_PATTERNS: Record<FeedbackEvent, number[] | null> = {
  messageSent: [0, 10],
  messageReceived: [0, 15],
  correct: [0, 25],
  wrong: [0, 15, 90, 15],
  answerShown: [0, 20],
  selected: [0, 10],
  activityDone: [0, 40],
  loaded: null,
};

export function playHaptic(event: FeedbackEvent) {
  const pattern = HAPTIC_PATTERNS[event];
  // iOS ignores the length and always vibrates for about 400 ms, too
  // strong for these moments, so it stays still until it has a proper
  // haptics engine (with the iOS return, L-6).
  if (!pattern || Platform.OS !== 'android') {
    return;
  }
  Vibration.vibrate(pattern);
}

/** Plugs haptics into feedback(); call once at start-up. */
export const registerHaptics = () =>
  registerFeedbackPlayer('haptics', playHaptic);
