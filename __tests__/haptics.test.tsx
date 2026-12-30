import React from 'react';
import renderer, {act} from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import {Platform, Vibration} from 'react-native';
import {afterEach, beforeEach, describe, expect, it, jest} from '@jest/globals';

import {feedback, setFeedbackPreferences} from '../src/hooks/useFeedback';
import {
  HAPTIC_PATTERNS,
  playHaptic,
  registerHaptics,
} from '../src/services/feedback/haptics';
import {
  ChatProvider,
  useChatProvider,
} from '../src/modules/Chat/hooks/useMessage';
import * as chatService from '../src/modules/Chat/service/chat-service';

jest.mock('../src/modules/Auth/hooks/use-auth', () => ({
  useAuthProvider: () => ({token: null}),
}));
jest.mock('../src/modules/Chat/service/chat-service');

const service = chatService as jest.Mocked<typeof chatService>;
const originalOS = Platform.OS;
const setOS = (os: typeof Platform.OS) =>
  Object.defineProperty(Platform, 'OS', {value: os, configurable: true});

let vibrate: jest.SpiedFunction<typeof Vibration.vibrate>;
let unplug: () => void;

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  setOS('android');
  vibrate = jest.spyOn(Vibration, 'vibrate').mockImplementation(() => {});
  setFeedbackPreferences({soundEffects: true, hapticFeedback: true});
  unplug = registerHaptics();
});

afterEach(() => {
  unplug();
  setOS(originalOS);
  vibrate.mockRestore();
});

describe('haptic patterns', () => {
  it('keep every pulse short and soft', () => {
    Object.values(HAPTIC_PATTERNS).forEach(pattern => {
      const pulses = (pattern ?? []).filter((_, i) => i % 2 === 1);
      pulses.forEach(ms => expect(ms).toBeLessThanOrEqual(40));
    });
  });

  it('make choosing in a lesson the lightest tap', () => {
    const total = (event: keyof typeof HAPTIC_PATTERNS) =>
      (HAPTIC_PATTERNS[event] ?? []).reduce((sum, ms) => sum + ms, 0);
    (['correct', 'wrong', 'answerShown', 'activityDone'] as const).forEach(
      event => expect(total('selected')).toBeLessThan(total(event)),
    );
  });

  it('vibrate for a moment on Android', () => {
    playHaptic('correct');
    expect(vibrate).toHaveBeenCalledWith(HAPTIC_PATTERNS.correct);
  });

  it('stay still while loading', () => {
    playHaptic('loaded');
    expect(vibrate).not.toHaveBeenCalled();
  });

  it('stay still on iOS, where the length cannot be set', () => {
    setOS('ios');
    playHaptic('correct');
    expect(vibrate).not.toHaveBeenCalled();
  });
});

describe('the Haptics switch', () => {
  it('vibrates through feedback() when on', () => {
    feedback('activityDone');
    expect(vibrate).toHaveBeenCalledWith(HAPTIC_PATTERNS.activityDone);
  });

  it('keeps the phone still when off', () => {
    setFeedbackPreferences({hapticFeedback: false});
    feedback('activityDone');
    feedback('wrong');
    expect(vibrate).not.toHaveBeenCalled();
  });
});

describe('chat haptics', () => {
  let chat: ReturnType<typeof useChatProvider>;
  const Probe = () => {
    chat = useChatProvider();
    return null;
  };

  beforeEach(() => {
    (NetInfo.addEventListener as jest.Mock).mockImplementation(() => () => {});
    service.startChatSession.mockResolvedValue('ref-1');
    service.streamChatMessage.mockResolvedValue({
      answer: 'Olá',
      quickReplies: [],
      topic: '',
      scenario: '',
      subject: '',
      suggestedSubject: '',
    });
  });

  it('taps once when a question is sent and once when the reply arrives', async () => {
    await act(async () => {
      renderer.create(
        <ChatProvider>
          <Probe />
        </ChatProvider>,
      );
    });
    await act(() => chat.sendMessage('o que é uma variável?'));

    expect(vibrate.mock.calls).toEqual([
      [HAPTIC_PATTERNS.messageSent],
      [HAPTIC_PATTERNS.messageReceived],
    ]);
  });
});
