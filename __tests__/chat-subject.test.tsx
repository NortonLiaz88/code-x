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
const reply = (fields: Partial<ChatReply> = {}): ChatReply => ({
  answer: 'Uma pilha guarda o último item no topo.',
  quickReplies: [],
  topic: 'Pilhas',
  scenario: 'concept',
  subject: 'data_structures',
  suggestedSubject: '',
  ...fields,
});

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

const tutorTexts = () =>
  chat.messages.filter(m => m.author.id === 'tutor').map(m => m.text);

describe('chat subject agents', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
    (NetInfo.addEventListener as jest.Mock).mockImplementation(() => () => {});
    service.startChatSession.mockResolvedValue('ref-1');
    service.streamChatMessage.mockResolvedValue(reply());
  });

  it('asks for the agent first, then for the scenario', async () => {
    await mount();
    expect(chat.canPickSubject).toBe(true);
    expect(chat.canPickScenario).toBe(false);

    act(() => chat.pickSubject('data_structures'));

    expect(chat.subject).toBe('data_structures');
    expect(chat.canPickSubject).toBe(false);
    expect(chat.canPickScenario).toBe(true);
    expect(tutorTexts()).toContain(
      'Sou o agente de Estruturas de dados. O que você quer fazer?',
    );
    expect(service.startChatSession).not.toHaveBeenCalled();
  });

  it('sends the agent with every question, next to the scenario', async () => {
    await mount();
    act(() => chat.pickSubject('data_structures'));
    act(() => chat.pickScenario('concept'));

    await act(() => chat.sendMessage('O que é uma pilha?'));
    await act(() => chat.sendMessage('E uma fila?'));

    expect(service.streamChatMessage.mock.calls.map(c => [c[5], c[6]])).toEqual(
      [
        ['concept', 'data_structures'],
        ['concept', 'data_structures'],
      ],
    );
  });

  it('skips both pickers when the student just writes, and shows the agent the tutor read', async () => {
    await mount();

    await act(() => chat.sendMessage('O que é uma pilha?'));

    expect(service.streamChatMessage.mock.calls[0][6]).toBeUndefined();
    expect(chat.subject).toBe('data_structures');
    expect(chat.canPickSubject).toBe(false);
    expect(chat.canPickScenario).toBe(false);
  });

  it('opens a chat with the suggested agent, with the question ready to send', async () => {
    service.streamChatMessage.mockResolvedValue(
      reply({subject: 'fundamentals', suggestedSubject: 'recursion_dp'}),
    );
    await mount();
    act(() => chat.pickSubject('fundamentals'));
    await act(() => chat.sendMessage('Como faço memoização?'));
    expect(chat.suggestedSubject).toBe('recursion_dp');

    act(() => chat.openSuggestedSubject());

    expect(chat.referenceId).toBeNull();
    expect(chat.subject).toBe('recursion_dp');
    expect(chat.suggestedSubject).toBe('');
    expect(chat.canPickScenario).toBe(true);
    expect(chat.currentMessage).toBe('Como faço memoização?');
    expect(tutorTexts()).toContain(
      'Sou o agente de Recursão e programação dinâmica. O que você quer fazer?',
    );
  });

  it('forgets the agent on a new chat', async () => {
    await mount();
    act(() => chat.pickSubject('algorithms'));
    act(() => chat.startNewConversation());

    expect(chat.subject).toBe('');
    expect(chat.canPickSubject).toBe(true);
  });

  it("shows the student's picks as their own messages", async () => {
    await mount();
    act(() => chat.pickSubject('algorithms'));
    act(() => chat.pickScenario('concept'));

    expect(
      chat.messages.filter(m => m.author.id === 'student').map(m => m.text),
    ).toEqual(['Algoritmos', 'Entender um conceito']);
    expect(service.startChatSession).not.toHaveBeenCalled();
  });

  it("offers the agent's own topics as quick replies", async () => {
    await mount();
    act(() => chat.pickSubject('recursion_dp'));
    act(() => chat.pickScenario('concept'));

    expect(chat.quickReplies).toEqual([
      'Recursão',
      'Memoização',
      'Programação dinâmica',
    ]);
  });
});
