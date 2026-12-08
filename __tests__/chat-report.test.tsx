import React from 'react';
import renderer, {act} from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import {beforeEach, describe, expect, it, jest} from '@jest/globals';

import {
  ChatProvider,
  useChatProvider,
} from '../src/modules/Chat/hooks/useMessage';
import * as chatService from '../src/modules/Chat/service/chat-service';
import {ChatReply} from '../src/modules/Chat/models/chat';

jest.mock('../src/modules/Auth/hooks/use-auth', () => ({
  useAuthProvider: () => ({token: null}),
}));
jest.mock('../src/modules/Chat/service/chat-service');

const service = chatService as jest.Mocked<typeof chatService>;
const reply: ChatReply = {
  answer: 'Uma pilha guarda itens em ordem LIFO.',
  quickReplies: [],
  topic: 'Pilhas',
  scenario: '',
  subject: '',
  suggestedSubject: '',
};

let chat: ReturnType<typeof useChatProvider>;
const Probe = () => {
  chat = useChatProvider();
  return null;
};

const mount = async () => {
  await act(async () => {
    renderer.create(
      <ChatProvider>
        <Probe />
      </ChatProvider>,
    );
  });
};

const tutorMessages = () => chat.messages.filter(m => m.author.id === 'tutor');

describe('reporting a tutor answer', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
    (NetInfo.addEventListener as jest.Mock).mockImplementation(() => () => {});
    service.startChatSession.mockResolvedValue('ref-1');
    service.reportAnswer.mockResolvedValue();
  });

  it('can be reported once the whole answer is in, not while it streams', async () => {
    let finish!: (value: ChatReply) => void;
    service.streamChatMessage.mockImplementation((_id, _text, onText) => {
      onText('Uma pilha guarda itens. ');
      return new Promise(resolve => {
        finish = resolve;
      });
    });
    await mount();

    let sending!: Promise<void>;
    await act(async () => {
      sending = chat.sendMessage('O que é uma pilha?');
    });
    // The greeting and the half-streamed answer: neither can be reported.
    expect(tutorMessages().map(m => !!m.generated)).toEqual([false, false]);

    await act(async () => {
      finish(reply);
      await sending;
    });
    expect(tutorMessages().map(m => !!m.generated)).toEqual([false, true]);
  });

  it('sends the answer, the question before it and the reason', async () => {
    service.streamChatMessage.mockResolvedValue(reply);
    await mount();
    await act(() => chat.sendMessage('O que é uma pilha?'));

    const answer = tutorMessages()[1];
    await act(() => chat.reportAnswer(answer, 'wrong'));

    expect(service.reportAnswer).toHaveBeenCalledWith('ref-1', {
      reason: 'wrong',
      answer: reply.answer,
      question: 'O que é uma pilha?',
    });
  });
});
