import {existsSync, readFileSync} from 'fs';
import {join} from 'path';
import {NativeModules, Platform} from 'react-native';
import {afterEach, beforeEach, describe, expect, it, jest} from '@jest/globals';

import {feedback, setFeedbackPreferences} from '../src/hooks/useFeedback';
import {
  playSound,
  registerSound,
  SOUND_EVENTS,
} from '../src/services/feedback/sound';

const originalOS = Platform.OS;
const setOS = (os: typeof Platform.OS) =>
  Object.defineProperty(Platform, 'OS', {value: os, configurable: true});

const play = jest.fn();
let unplug: () => void;

beforeEach(() => {
  play.mockClear();
  setOS('android');
  NativeModules.FeedbackSound = {play};
  setFeedbackPreferences({soundEffects: true, hapticFeedback: false});
  unplug = registerSound();
});

afterEach(() => {
  unplug();
  setOS(originalOS);
  delete NativeModules.FeedbackSound;
});

describe('sound effects', () => {
  it.each(SOUND_EVENTS)('play a sound for %s', event => {
    playSound(event);
    expect(play).toHaveBeenCalledWith(event);
  });

  it.each(SOUND_EVENTS)('have a file and a native entry for %s', event => {
    const main = join(__dirname, '../android/app/src/main');
    const file = `feedback_${event.replace(/[A-Z]/g, c => `_${c}`)}`;
    const name = file.toLowerCase();
    expect(existsSync(join(main, `res/raw/${name}.wav`))).toBe(true);
    expect(
      readFileSync(join(main, 'java/com/codex/FeedbackSoundModule.kt'), 'utf8'),
    ).toContain(`"${event}" to R.raw.${name},`);
  });

  it.each(['loaded', 'selected'] as const)('stay quiet for %s', event => {
    playSound(event);
    expect(play).not.toHaveBeenCalled();
  });

  it('stay quiet on iOS for now', () => {
    setOS('ios');
    playSound('correct');
    expect(play).not.toHaveBeenCalled();
  });

  it('stay quiet when the native player is missing', () => {
    delete NativeModules.FeedbackSound;
    expect(() => playSound('correct')).not.toThrow();
  });

  it('play through feedback() when the switch is on', () => {
    feedback('messageReceived');
    expect(play).toHaveBeenCalledWith('messageReceived');
  });

  it('stay quiet when the Sound effects switch is off', () => {
    setFeedbackPreferences({soundEffects: false});
    feedback('messageReceived');
    feedback('activityDone');
    expect(play).not.toHaveBeenCalled();
  });
});
