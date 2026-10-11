import React, {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useState,
} from 'react';
import uuid from 'react-native-uuid';

import {Message, MessageStatus, MessageType} from '../../../models/message';
import {useAuthProvider} from '../../Auth/hooks/use-auth';
import {ChatConversation, ChatHistoryMessage} from '../models/chat';
import {
  getConversationMessages,
  sendChatMessage,
  startChatSession,
} from '../service/chat-service';

export const STUDENT_ID = 'student';
export const TUTOR_ID = 'tutor';

const GREETING =
  'Olá! Eu sou o seu tutor de programação. Escreva a sua dúvida.';

const textMessage = (
  text: string,
  authorId: string,
  status?: MessageStatus,
): Message => ({
  id: uuid.v4().toString(),
  text,
  type: MessageType.Text,
  author: {id: authorId},
  createdAt: Date.now(),
  status,
});

const greeting = (): Message[] => [textMessage(GREETING, TUTOR_ID)];

/** Messages from GET /chat/sessions/:id/messages, as the chat shows them. */
export const toChatMessages = (history: ChatHistoryMessage[]): Message[] =>
  history.map(item =>
    textMessage(
      item.content,
      item.role === 'user' ? STUDENT_ID : TUTOR_ID,
      item.role === 'user' ? MessageStatus.Sended : undefined,
    ),
  );

/** The quick replies of the tutor's last message, if it was the last one. */
export const lastQuickReplies = (history: ChatHistoryMessage[]): string[] => {
  const last = history[history.length - 1];
  return last?.role === 'assistant' ? last.quickReplies ?? [] : [];
};

interface ChatProviderProps {
  children: ReactNode;
}

interface ChatContextData {
  referenceId: string | null;
  topic: string;
  messages: Message[];
  quickReplies: string[];
  currentMessage: string;
  loadingResponse: boolean;
  loadingConversation: boolean;
  setCurrentMessage: (value: string) => void;
  sendMessage: (text?: string) => Promise<void>;
  resendMessage: (failed: Message) => Promise<void>;
  startNewConversation: () => void;
  openConversation: (conversation: ChatConversation) => Promise<void>;
}

export const ChatContext = createContext({} as ChatContextData);

const ChatProvider: React.FC<ChatProviderProps> = ({
  children,
}: ChatProviderProps) => {
  const [referenceId, setReferenceId] = useState<string | null>(null);
  const [topic, setTopic] = useState('');
  const [messages, setMessages] = useState<Message[]>(greeting);
  const [quickReplies, setQuickReplies] = useState<string[]>([]);
  const [currentMessage, setCurrentMessage] = useState('');
  const [loadingResponse, setLoadingResponse] = useState(false);
  const [loadingConversation, setLoadingConversation] = useState(false);
  const {token} = useAuthProvider();

  const setStatus = (id: string, status: MessageStatus) =>
    setMessages(old =>
      old.map(item => (item.id === id ? {...item, status} : item)),
    );

  const sendMessage = async (text?: string) => {
    const content = (text ?? currentMessage).trim();
    if (!content || loadingResponse) {
      return;
    }

    const studentMessage = textMessage(
      content,
      STUDENT_ID,
      MessageStatus.Pending,
    );
    setMessages(old => [...old, studentMessage]);
    setCurrentMessage('');
    setQuickReplies([]);
    setLoadingResponse(true);

    try {
      // The session is created with the first question, so empty chats
      // never show up in the history.
      let id = referenceId;
      if (!id) {
        id = await startChatSession();
        setReferenceId(id);
      }

      const reply = await sendChatMessage(id, content);
      setStatus(studentMessage.id, MessageStatus.Sended);
      setMessages(old => [...old, textMessage(reply.answer, TUTOR_ID)]);
      setQuickReplies(reply.quickReplies);
      if (reply.topic) {
        setTopic(current => current || reply.topic);
      }
    } catch (err) {
      setStatus(studentMessage.id, MessageStatus.Failed);
    } finally {
      setLoadingResponse(false);
    }
  };

  const resendMessage = async (failed: Message) => {
    setMessages(old => old.filter(item => item.id !== failed.id));
    await sendMessage(failed.text);
  };

  const startNewConversation = () => {
    setReferenceId(null);
    setTopic('');
    setMessages(greeting());
    setQuickReplies([]);
    setCurrentMessage('');
  };

  // A new login never sees the previous account's conversation.
  useEffect(() => {
    startNewConversation();
  }, [token]);

  const openConversation = async (conversation: ChatConversation) => {
    setLoadingConversation(true);
    try {
      const history = await getConversationMessages(conversation.referenceId);
      setReferenceId(conversation.referenceId);
      setTopic(conversation.topic);
      setMessages(toChatMessages(history));
      setQuickReplies(lastQuickReplies(history));
      setCurrentMessage('');
    } finally {
      setLoadingConversation(false);
    }
  };

  return (
    <ChatContext.Provider
      value={{
        referenceId,
        topic,
        messages,
        quickReplies,
        currentMessage,
        loadingResponse,
        loadingConversation,
        setCurrentMessage,
        sendMessage,
        resendMessage,
        startNewConversation,
        openConversation,
      }}>
      {children}
    </ChatContext.Provider>
  );
};

function useChatProvider(): ChatContextData {
  const context = useContext(ChatContext);
  return context;
}

export {ChatProvider, useChatProvider};
