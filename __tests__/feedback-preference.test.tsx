import React from 'react';
import renderer, {act} from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {beforeEach, describe, expect, it, jest} from '@jest/globals';

type FeedbackModule = typeof import('../src/hooks/useFeedback');

// A fresh module per test, like a fresh app start.
let mod: FeedbackModule;
let sound: jest.Mock<(event: string) => void>;
let haptics: jest.Mock<(event: string) => void>;

const start = () => {
  jest.isolateModules(() => {
    // Same React and storage as the test, so hooks and saved values work.
    jest.doMock('react', () => React);
    jest.doMock('@react-native-async-storage/async-storage', () => AsyncStorage);
    mod = require('../src/hooks/useFeedback');
  });
  sound = jest.fn();
  haptics = jest.fn();
  mod.registerFeedbackPlayer('sound', sound);
  mod.registerFeedbackPlayer('haptics', haptics);
};

describe('feedback()', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    start();
  });

  it.each([
    [true, true, 1, 1],
    [true, false, 1, 0],
    [false, true, 0, 1],
    [false, false, 0, 0],
  ])(
    'with sound %s and haptics %s plays sound %i and haptics %i times',
    (soundEffects, hapticFeedback, soundCalls, hapticCalls) => {
      mod.setFeedbackPreferences({soundEffects, hapticFeedback});
      mod.feedback('messageSent');
      expect(sound).toHaveBeenCalledTimes(soundCalls);
      expect(haptics).toHaveBeenCalledTimes(hapticCalls);
      if (soundCalls) {
        expect(sound).toHaveBeenCalledWith('messageSent');
      }
    },
  );

  it('plays both by default, like the profile defaults', () => {
    mod.feedback('correct');
    expect(sound).toHaveBeenCalledWith('correct');
    expect(haptics).toHaveBeenCalledWith('correct');
  });

  it('leaves a switch alone when the profile does not say', () => {
    mod.setFeedbackPreferences({soundEffects: false});
    mod.setFeedbackPreferences({});
    mod.feedback('wrong');
    expect(sound).not.toHaveBeenCalled();
    expect(haptics).toHaveBeenCalledTimes(1);
  });

  it('keeps going when a player fails', () => {
    sound.mockImplementation(() => {
      throw new Error('no audio');
    });
    expect(() => mod.feedback('activityDone')).not.toThrow();
    expect(haptics).toHaveBeenCalledWith('activityDone');
  });

  it('stops playing a channel once its player is unplugged', () => {
    const other = jest.fn();
    const unplug = mod.registerFeedbackPlayer('sound', other);
    unplug();
    mod.feedback('loaded');
    expect(other).not.toHaveBeenCalled();
  });
});

describe('saved switches', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('stay off after a restart, before the profile loads', async () => {
    start();
    mod.setFeedbackPreferences({soundEffects: false, hapticFeedback: false});
    await Promise.resolve();
    expect(await AsyncStorage.getItem('codex.feedback.sound')).toBe('off');

    start();
    await mod.loadFeedbackPreferences();
    mod.feedback('messageReceived');
    expect(sound).not.toHaveBeenCalled();
    expect(haptics).not.toHaveBeenCalled();
  });

  it('do not undo a newer value from the profile', async () => {
    await AsyncStorage.setItem('codex.feedback.haptics', 'off');
    start();
    const loading = mod.loadFeedbackPreferences();
    mod.setFeedbackPreferences({hapticFeedback: true});
    await loading;
    mod.feedback('messageSent');
    expect(haptics).toHaveBeenCalledTimes(1);
    expect(await AsyncStorage.getItem('codex.feedback.haptics')).toBe('on');
  });
});

describe('useFeedback()', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('shows the switches and follows changes', async () => {
    await AsyncStorage.setItem('codex.feedback.sound', 'off');
    start();
    let seen: ReturnType<FeedbackModule['useFeedback']> | null = null;
    const Probe = () => {
      seen = mod.useFeedback();
      return null;
    };
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<Probe />);
    });
    expect(seen).toMatchObject({soundEffects: false, hapticFeedback: true});

    act(() => mod.setFeedbackPreferences({hapticFeedback: false}));
    expect(seen).toMatchObject({soundEffects: false, hapticFeedback: false});
    act(() => tree.unmount());
  });
});
