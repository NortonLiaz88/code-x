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
import {MessageStatus} from '../src/models/message';

// A token whose payload names account 1, as the API issues them.
const encode = (value: object) =>
  Buffer.from(JSON.stringify(value)).toString('base64url');
const mockToken = `${encode({alg: 'HS256'})}.${encode({payload: {id: 1}})}.sig`;

jest.mock('../src/modules/Auth/hooks/use-auth', () => ({
  useAuthProvider: () => ({token: mockToken}),
}));
jest.mock('../src/modules/Chat/service/chat-service');

const service = chatService as jest.Mocked<typeof chatService>;
const reply = {
  answer: 'Uma pilha é LIFO.',
  quickReplies: ['push'],
  topic: '',
  scenario: '' as const,
  subject: '' as const,
  suggestedSubject: '' as const,
};
const networkError = () => new Error('Network error');

let connectionListener: (state: object) => void = () => {};
const setConnected = async (connected: boolean) => {
  await act(async () => {
    connectionListener({
      isConnected: connected,
      isInternetReachable: connected,
    });
  });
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

const student = () => chat.messages.filter(m => m.author.id === 'student');
const tutor = () => chat.messages.filter(m => m.author.id === 'tutor');

describe('offline questions', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
    (NetInfo.addEventListener as jest.Mock).mockImplementation(
      (listener: any) => {
        connectionListener = listener;
        return () => {};
      },
    );
    service.startChatSession.mockResolvedValue('ref-1');
    service.streamChatMessage.mockResolvedValue(reply);
    service.sendChatMessage.mockResolvedValue(reply);
    service.getConversationMessages.mockResolvedValue([]);
  });

  it('keeps a question asked offline and answers it once the connection returns', async () => {
    await mount();
    await setConnected(false);

    await act(() => chat.sendMessage('O que é uma pilha?'));

    expect(service.startChatSession).not.toHaveBeenCalled();
    expect(student()[0].status).toBe(MessageStatus.Waiting);
    expect(await AsyncStorage.getItem('@codex:chatQueue:1')).toContain(
      'O que é uma pilha?',
    );

    await setConnected(true);
    await setConnected(true);

    expect(service.startChatSession).toHaveBeenCalledTimes(1);
    expect(service.streamChatMessage).toHaveBeenCalledTimes(1);
    const [referenceId, text, , , clientMessageId] =
      service.streamChatMessage.mock.calls[0];
    expect([referenceId, text]).toEqual(['ref-1', 'O que é uma pilha?']);
    expect(clientMessageId).toBe(student()[0].id);
    expect(student()[0].status).toBe(MessageStatus.Sended);
    expect(tutor().map(m => m.text)).toContain('Uma pilha é LIFO.');
    expect(await AsyncStorage.getItem('@codex:chatQueue:1')).toBeNull();
  });

  it('keeps a question whose connection drops mid-send and resends it with the same id', async () => {
    await mount();
    service.streamChatMessage.mockRejectedValueOnce(networkError());
    service.sendChatMessage.mockRejectedValueOnce(networkError());

    await act(() => chat.sendMessage('E uma fila?'));

    expect(student()[0].status).toBe(MessageStatus.Waiting);
    const firstId = service.streamChatMessage.mock.calls[0][4];

    await setConnected(true);

    expect(service.streamChatMessage).toHaveBeenCalledTimes(2);
    expect(service.streamChatMessage.mock.calls[1][4]).toBe(firstId);
    expect(student()[0].status).toBe(MessageStatus.Sended);
    expect(tutor().filter(m => m.text === 'Uma pilha é LIFO.')).toHaveLength(1);
  });

  it('sends the questions left waiting when the app is opened again', async () => {
    await AsyncStorage.setItem(
      '@codex:chatQueue:1',
      JSON.stringify([
        {id: 'q1', text: 'Primeira', conversation: 'ref-9', createdAt: 1},
        {id: 'q2', text: 'Segunda', conversation: 'ref-9', createdAt: 2},
      ]),
    );

    await mount();

    expect(service.streamChatMessage.mock.calls.map(c => c[1])).toEqual([
      'Primeira',
      'Segunda',
    ]);
    expect(chat.referenceId).toBe('ref-9');
    expect(student().map(m => m.status)).toEqual([
      MessageStatus.Sended,
      MessageStatus.Sended,
    ]);
  });

  it('marks a question the server refuses as failed instead of waiting', async () => {
    await mount();
    service.streamChatMessage.mockRejectedValueOnce(
      Object.assign(new Error('refused'), {status: 500}),
    );
    service.sendChatMessage.mockRejectedValueOnce({response: {status: 500}});

    await act(() => chat.sendMessage('Oi'));

    expect(student()[0].status).toBe(MessageStatus.Failed);
    expect(await AsyncStorage.getItem('@codex:chatQueue:1')).toBeNull();
  });
});
