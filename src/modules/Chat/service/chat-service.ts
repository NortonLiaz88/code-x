import api from '../../../services/api';
import {postEventStream} from './event-stream';
import {
  ChatConversation,
  ChatHistoryMessage,
  ChatReply,
  TutorScenario,
} from '../models/chat';

const toReply = (data: any): ChatReply => ({
  answer: data?.answer ?? '',
  quickReplies: data?.quickReplies ?? [],
  topic: data?.topic ?? '',
  scenario: data?.scenario ?? '',
});

export const startChatSession = async (): Promise<string> => {
  const {data} = await api.post('/chat/start-session');
  return data.referenceId;
};

export const sendChatMessage = async (
  referenceId: string,
  message: string,
  clientMessageId?: string,
  scenario?: TutorScenario,
): Promise<ChatReply> => {
  const {data} = await api.post<ChatReply>('/chat/send-message', {
    referenceId,
    message,
    clientMessageId,
    scenario,
  });
  return toReply(data);
};

export const listConversations = async (): Promise<ChatConversation[]> => {
  const {data} = await api.get<ChatConversation[]>('/chat/sessions');
  return data ?? [];
};

export const getConversationMessages = async (
  referenceId: string,
): Promise<ChatHistoryMessage[]> => {
  const {data} = await api.get<ChatHistoryMessage[]>(
    `/chat/sessions/${referenceId}/messages`,
  );
  return data ?? [];
};

const authHeaders = (): Record<string, string> => {
  const headers = api.defaults.headers as any;
  const authorization =
    headers?.common?.Authorization ?? headers?.Authorization;
  return authorization ? {Authorization: String(authorization)} : {};
};

/**
 * Sends a question through POST /chat/send-message/stream. onText gets the
 * answer text as it arrives; the promise resolves with the final reply.
 */
export const streamChatMessage = async (
  referenceId: string,
  message: string,
  onText: (text: string) => void,
  signal?: AbortSignal,
  clientMessageId?: string,
  scenario?: TutorScenario,
): Promise<ChatReply> => {
  let reply: ChatReply | null = null;
  let failed = false;

  await postEventStream(
    `${api.defaults.baseURL}/chat/send-message/stream`,
    {referenceId, message, clientMessageId, scenario},
    authHeaders(),
    ({event, data}) => {
      const payload = JSON.parse(data);
      if (event === 'delta') {
        onText(payload.text ?? '');
      } else if (event === 'done') {
        reply = toReply(payload);
      } else if (event === 'error') {
        failed = true;
      }
    },
    signal,
  );

  if (failed || !reply) {
    throw new Error('The tutor stream ended without a reply');
  }
  return reply;
};
