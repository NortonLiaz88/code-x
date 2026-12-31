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
import {StreamHttpError} from '../src/modules/Chat/service/event-stream';
import {onToast, ToastMessage} from '../src/utils/toast';

// A token whose payload names account 1, as the API issues them.
const encode = (value: object) =>
  Buffer.from(JSON.stringify(value)).toString('base64url');
const tokenOf = (id: number, exp = 0) =>
  `${encode({alg: 'HS256'})}.${encode({payload: {id}, exp})}.sig`;
let mockToken = tokenOf(1);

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

const screen = () => (
  <ChatProvider>
    <Probe />
  </ChatProvider>
);
let tree: renderer.ReactTestRenderer;
const mount = async () => {
  await act(async () => {
    tree = renderer.create(screen());
  });
};

const student = () => chat.messages.filter(m => m.author.id === 'student');
const tutor = () => chat.messages.filter(m => m.author.id === 'tutor');

describe('offline questions', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    mockToken = tokenOf(1);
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

  it('waits five seconds, on one route, while the API still answers it', async () => {
    jest.useFakeTimers();
    try {
      await mount();
      service.streamChatMessage.mockRejectedValueOnce(new StreamHttpError(409));

      let sent: Promise<void> | undefined;
      await act(async () => {
        sent = chat.sendMessage('O que é uma pilha?');
        await jest.advanceTimersByTimeAsync(4900);
      });

      expect(service.streamChatMessage).toHaveBeenCalledTimes(1);
      expect(service.sendChatMessage).not.toHaveBeenCalled();
      expect(student()[0].status).toBe(MessageStatus.Pending);

      await act(async () => {
        await jest.advanceTimersByTimeAsync(200);
        await sent;
      });

      expect(service.streamChatMessage).toHaveBeenCalledTimes(2);
      expect(service.sendChatMessage).not.toHaveBeenCalled();
      expect(student()[0].status).toBe(MessageStatus.Sended);
    } finally {
      jest.useRealTimers();
    }
  });

  it('keeps the open conversation when the session is renewed', async () => {
    await mount();
    await act(() => chat.sendMessage('O que é uma pilha?'));

    mockToken = tokenOf(1, 3600);
    await act(async () => tree.update(screen()));

    expect(student().map(m => m.text)).toEqual(['O que é uma pilha?']);
    expect(chat.referenceId).toBe('ref-1');
  });

  it("never shows one student's conversation to the next", async () => {
    await mount();
    await act(() => chat.sendMessage('O que é uma pilha?'));

    mockToken = tokenOf(2);
    await act(async () => tree.update(screen()));

    expect(student()).toEqual([]);
    expect(chat.referenceId).toBeNull();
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

  const refuse = async (status: number, data?: object) => {
    await mount();
    service.streamChatMessage.mockRejectedValueOnce(new Error('refused'));
    service.sendChatMessage.mockRejectedValueOnce({response: {status, data}});
    await act(() => chat.sendMessage('Oi'));
    return student()[0];
  };

  it.each([
    [
      503,
      'O tutor está fora do ar agora. Tente de novo em alguns minutos.',
      'TUTOR_UNAVAILABLE',
    ],
    [
      429,
      'Você chegou ao limite de perguntas de hoje. Amanhã você pode perguntar de novo.',
      'TUTOR_DAILY_LIMIT',
    ],
  ])(
    'says why, in the words of a %s from the API',
    async (status, message, error) => {
      expect(await refuse(status, {error, message})).toMatchObject({
        status: MessageStatus.Failed,
        failure: message,
      });
    },
  );

  it('keeps an error of the server to itself', async () => {
    const question = await refuse(500, {message: 'Internal server error'});

    expect(question.status).toBe(MessageStatus.Failed);
    expect(question.failure).toBeUndefined();
  });

  it('forgets why once the question is sent again', async () => {
    await refuse(503, {error: 'TUTOR_UNAVAILABLE', message: 'Fora do ar.'});

    await act(() => chat.resendMessage(student()[0]));

    expect(student()).toHaveLength(1);
    expect(student()[0]).toMatchObject({status: MessageStatus.Sended});
    expect(student()[0].failure).toBeUndefined();
  });

  it('says that a question is too long before sending it, and keeps the text', async () => {
    const toasts: ToastMessage[] = [];
    const stop = onToast(toast => toasts.push(toast));
    await mount();
    const long = 'x'.repeat(4001);
    act(() => chat.setCurrentMessage(long));

    await act(() => chat.sendMessage());

    expect(chat.currentMessage).toBe(long);
    expect(student()).toHaveLength(0);
    expect(service.streamChatMessage).not.toHaveBeenCalled();
    expect(toasts).toEqual([
      expect.objectContaining({
        message: expect.stringContaining('4000 caracteres, e a sua tem 4001'),
      }),
    ]);

    act(() => chat.setCurrentMessage('x'.repeat(4000)));
    await act(() => chat.sendMessage());
    expect(student()).toHaveLength(1);
    stop();
  });
});
