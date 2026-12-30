import {NativeModules, Platform} from 'react-native';

import {FeedbackEvent, registerFeedbackPlayer} from '../../hooks/useFeedback';

/**
 * The moments with a sound. Loading stays quiet, and so does choosing in a
 * lesson: one answer can take many taps, so they only vibrate. The sounds
 * are made by tools/sounds/make_sounds.py and live in
 * android/app/src/main/res/raw.
 */
export const SOUND_EVENTS: readonly FeedbackEvent[] = [
  'messageSent',
  'messageReceived',
  'correct',
  'wrong',
  'answerShown',
  'activityDone',
];

type FeedbackSoundModule = {play: (name: FeedbackEvent) => void};

export function playSound(event: FeedbackEvent) {
  // Android only for now; iOS comes back with L-6. The native side also
  // stays quiet when the phone is on silent or vibrate.
  const player: FeedbackSoundModule | undefined = NativeModules.FeedbackSound;
  if (Platform.OS !== 'android' || !player || !SOUND_EVENTS.includes(event)) {
    return;
  }
  player.play(event);
}

/** Plugs sound into feedback(); call once at start-up. */
export const registerSound = () => registerFeedbackPlayer('sound', playSound);
