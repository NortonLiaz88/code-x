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
const reply = (scenario: ChatReply['scenario']): ChatReply => ({
  answer: 'Qual linha?',
  quickReplies: [],
  topic: 'Variáveis',
  scenario,
  subject: '',
  suggestedSubject: '',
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

describe('chat scenarios', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
    (NetInfo.addEventListener as jest.Mock).mockImplementation(() => () => {});
    service.startChatSession.mockResolvedValue('ref-1');
    service.streamChatMessage.mockResolvedValue(reply('fix_error'));
  });

  it('offers the picker on a new chat, then asks for what the pick needs', async () => {
    await mount();
    act(() => chat.pickSubject('fundamentals'));
    expect(chat.canPickScenario).toBe(true);
    expect(chat.scenario).toBe('');

    act(() => chat.pickScenario('fix_error'));

    expect(chat.canPickScenario).toBe(false);
    expect(chat.scenario).toBe('fix_error');
    expect(tutorTexts()).toContain(
      'Cole o código e a mensagem de erro que apareceu.',
    );
    expect(service.startChatSession).not.toHaveBeenCalled();
  });

  it('sends the pick with every question of the conversation', async () => {
    await mount();
    act(() => chat.pickScenario('fix_error'));

    await act(() => chat.sendMessage('deu NameError'));
    await act(() => chat.sendMessage('na linha 2'));

    expect(service.streamChatMessage.mock.calls.map(c => c[5])).toEqual([
      'fix_error',
      'fix_error',
    ]);
  });

  it('offers subjects as quick replies for concepts and practice', async () => {
    await mount();
    act(() => chat.pickScenario('practice'));

    expect(chat.quickReplies).toEqual([
      'Variáveis',
      'Laços de repetição',
      'Funções',
    ]);
  });

  it("shows the scenario the tutor read when the student didn't pick", async () => {
    await mount();

    await act(() => chat.sendMessage('deu TypeError'));

    expect(service.streamChatMessage.mock.calls[0][5]).toBeUndefined();
    expect(chat.scenario).toBe('fix_error');
    expect(chat.canPickScenario).toBe(false);
  });

  it('shows no scenario for a free question and starts over on a new chat', async () => {
    service.streamChatMessage.mockResolvedValue(reply('general'));
    await mount();
    act(() => chat.pickScenario('concept'));
    act(() => chat.startNewConversation());

    expect(chat.scenario).toBe('');
    expect(chat.canPickSubject).toBe(true);
    act(() => chat.pickSubject('fundamentals'));
    expect(chat.canPickScenario).toBe(true);

    await act(() => chat.sendMessage('oi'));
    expect(chat.scenario).toBe('');
  });
});
