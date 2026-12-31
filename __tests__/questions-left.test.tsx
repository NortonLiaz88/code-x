import React from 'react';
import renderer, {act} from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {afterEach, beforeEach, describe, expect, it, jest} from '@jest/globals';

import {
  ChatProvider,
  useChatProvider,
} from '../src/modules/Chat/hooks/useMessage';
import * as chatService from '../src/modules/Chat/service/chat-service';
import {ChatReply} from '../src/modules/Chat/models/chat';
import api from '../src/services/api';
import {questionsLeftText} from '../src/screens/Chat';

let mockToken = '';
jest.mock('../src/modules/Auth/hooks/use-auth', () => ({
  useAuthProvider: () => ({token: mockToken}),
}));
jest.mock('../src/modules/Chat/service/chat-service');

const service = chatService as jest.Mocked<typeof chatService>;
const answer = (questionsLeft?: number): ChatReply => ({
  answer: 'Um laço repete.',
  quickReplies: [],
  topic: 'Laços',
  scenario: '',
  subject: '',
  suggestedSubject: '',
  questionsLeft,
});

let chat: ReturnType<typeof useChatProvider>;
const Probe = () => {
  chat = useChatProvider();
  return null;
};
const screen = () => (
  <ChatProvider>
    <Probe />
  </ChatProvider>
);
let tree: renderer.ReactTestRenderer;
const ask = async (left?: number) => {
  service.streamChatMessage.mockResolvedValueOnce(answer(left));
  await act(() => chat.sendMessage('O que é um laço?'));
};

describe('the questions left in the day', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    mockToken = 'ana';
    await AsyncStorage.clear();
    service.startChatSession.mockResolvedValue('ref-1');
    await act(async () => {
      tree = renderer.create(screen());
    });
  });
  afterEach(() => {
    jest.useRealTimers();
    act(() => tree.unmount());
  });

  it('show only once the API says how many', async () => {
    expect(chat.questionsLeft).toBeUndefined();
    await ask();
    expect(chat.questionsLeft).toBeUndefined();
    await ask(10);
    expect(chat.questionsLeft).toBe(10);
    await ask(9);
    expect(chat.questionsLeft).toBe(9);
  });

  it('are of the student, so a new conversation keeps them', async () => {
    await ask(3);
    act(() => chat.startNewConversation());

    expect(chat.questionsLeft).toBe(3);
  });

  it('are not the next student’s', async () => {
    await ask(3);
    mockToken = 'beto';
    await act(async () => tree.update(screen()));

    expect(chat.questionsLeft).toBeUndefined();
  });

  it('go away with the day', async () => {
    await ask(0);
    const tomorrow = Date.now() + 24 * 60 * 60 * 1000;
    jest.useFakeTimers({now: tomorrow});
    act(() => chat.setCurrentMessage('Bom dia'));

    expect(chat.questionsLeft).toBeUndefined();
  });

  it('come from the API with each answer', async () => {
    const real = jest.requireActual<typeof chatService>(
      '../src/modules/Chat/service/chat-service',
    );
    const post = jest.spyOn(api, 'post');
    post.mockResolvedValueOnce({data: {answer: 'Oi', questionsLeft: 0}});
    post.mockResolvedValueOnce({data: {answer: 'Oi'}});

    expect((await real.sendChatMessage('ref-1', 'Oi')).questionsLeft).toBe(0);
    expect(
      (await real.sendChatMessage('ref-1', 'Oi')).questionsLeft,
    ).toBeUndefined();
  });

  it.each([
    [undefined, ''],
    [10, 'Você ainda pode fazer 10 perguntas hoje.'],
    [1, 'Você ainda pode fazer 1 pergunta hoje.'],
    [0, 'Você já fez todas as perguntas de hoje. Amanhã você pode fazer mais.'],
  ])('are said in words: %s', (left, words) => {
    expect(questionsLeftText(left)).toBe(words);
  });
});
