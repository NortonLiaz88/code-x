import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {beforeEach, expect, it, jest} from '@jest/globals';
import {getApps} from '@react-native-firebase/app';
import {logEvent} from '@react-native-firebase/analytics';
import {recordError} from '@react-native-firebase/crashlytics';

import {
  ChatProvider,
  useChatProvider,
} from '../src/modules/Chat/hooks/useMessage';
import * as chatService from '../src/modules/Chat/service/chat-service';
import {setSwitch} from '../src/services/monitoring';

const encode = (value: object) =>
  Buffer.from(JSON.stringify(value)).toString('base64url');
const mockToken = `${encode({alg: 'HS256'})}.${encode({payload: {id: 1}})}.sig`;

jest.mock('../src/modules/Auth/hooks/use-auth', () => ({
  useAuthProvider: () => ({token: mockToken}),
}));
jest.mock('../src/modules/Chat/service/chat-service');

type Mock = jest.Mock<(...args: any[]) => any>;
const service = chatService as jest.Mocked<typeof chatService>;
const events = logEvent as unknown as Mock;
const reports = recordError as unknown as Mock;
const QUESTION = 'Meu nome é Ana Souza. O que é uma pilha?';
const reply = {
  answer: 'Ana, uma pilha é LIFO.',
  quickReplies: [],
  topic: '',
  scenario: '' as const,
  subject: '' as const,
  suggestedSubject: '' as const,
};

let chat: ReturnType<typeof useChatProvider>;
const Probe = () => {
  chat = useChatProvider();
  return null;
};
const mount = () =>
  act(async () => {
    renderer.create(
      <ChatProvider>
        <Probe />
      </ChatProvider>,
    );
  });

beforeEach(async () => {
  (getApps as unknown as Mock).mockReturnValue([{}]);
  service.startChatSession.mockResolvedValue('ref-1');
  service.streamChatMessage.mockResolvedValue(reply);
  service.sendChatMessage.mockResolvedValue(reply);
  service.getConversationMessages.mockResolvedValue([]);
  await setSwitch('usageData', true);
  await setSwitch('crashReports', true);
  events.mockClear();
  reports.mockClear();
});

it('says that a tutor conversation started, once, and nothing of what was written', async () => {
  await mount();

  await act(() => chat.sendMessage(QUESTION));
  await act(() => chat.sendMessage('E uma fila, Ana?'));

  expect(service.streamChatMessage).toHaveBeenCalledTimes(2);
  expect(events.mock.calls.map(call => call.slice(1))).toEqual([
    ['tutor_conversation_started', {}],
  ]);
});

it('reports a question the server refused without the question', async () => {
  const refused = Object.assign(new Error(`Cannot answer: ${QUESTION}`), {
    response: {status: 500, data: {question: QUESTION}},
  });
  service.streamChatMessage.mockRejectedValue(refused);
  service.sendChatMessage.mockRejectedValue(refused);
  await mount();

  await act(() => chat.sendMessage(QUESTION));

  expect(reports).toHaveBeenCalledTimes(1);
  const [, sent, where] = reports.mock.calls[0] as [unknown, Error, string];
  expect(where).toBe('chat.send');
  expect(sent.message).toBe('');
  expect(JSON.stringify([sent.name, sent.message, sent.stack])).not.toMatch(
    /ana|souza|pilha/i,
  );
});
