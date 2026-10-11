import api from '../../../services/api';
import {ChatConversation, ChatHistoryMessage, ChatReply} from '../models/chat';

export const startChatSession = async (): Promise<string> => {
  const {data} = await api.post('/chat/start-session');
  return data.referenceId;
};

export const sendChatMessage = async (
  referenceId: string,
  message: string,
): Promise<ChatReply> => {
  const {data} = await api.post<ChatReply>('/chat/send-message', {
    referenceId,
    message,
  });
  return {
    answer: data?.answer ?? '',
    quickReplies: data?.quickReplies ?? [],
    topic: data?.topic ?? '',
  };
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
