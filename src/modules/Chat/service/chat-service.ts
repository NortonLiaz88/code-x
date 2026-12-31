import api from '../../../services/api';
import {postEventStream} from './event-stream';
import {
  ChatConversation,
  ChatHistoryMessage,
  ChatReply,
  TutorScenario,
  TutorSubject,
  asSubject,
} from '../models/chat';

const toReply = (data: any): ChatReply => ({
  answer: data?.answer ?? '',
  quickReplies: data?.quickReplies ?? [],
  topic: data?.topic ?? '',
  scenario: data?.scenario ?? '',
  subject: asSubject(data?.subject),
  suggestedSubject: asSubject(data?.suggestedSubject),
  questionsLeft: data?.questionsLeft ?? undefined,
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
  subject?: TutorSubject,
): Promise<ChatReply> => {
  const {data} = await api.post<ChatReply>('/chat/send-message', {
    referenceId,
    message,
    clientMessageId,
    scenario,
    subject,
  });
  return toReply(data);
};

export type ReportReason = 'offensive' | 'wrong' | 'other';

/** Reports one of the tutor's answers, as the chat showed it. */
export const reportAnswer = async (
  referenceId: string,
  report: {reason: ReportReason; answer: string; question?: string},
): Promise<void> => {
  await api.post(`/chat/sessions/${referenceId}/reports`, report);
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
  subject?: TutorSubject,
): Promise<ChatReply> => {
  let reply: ChatReply | null = null;
  let failed = false;

  await postEventStream(
    `${api.defaults.baseURL}/chat/send-message/stream`,
    {referenceId, message, clientMessageId, scenario, subject},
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
