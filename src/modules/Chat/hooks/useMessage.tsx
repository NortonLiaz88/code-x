import React, {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useRef,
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
  streamChatMessage,
} from '../service/chat-service';
import {SentenceBuffer} from '../utils/sentence-buffer';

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
  waitingForTutor: boolean;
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
  // True until the first piece of the tutor's answer is on screen.
  const [waitingForTutor, setWaitingForTutor] = useState(false);
  const stream = useRef<AbortController | null>(null);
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

      const reply = await askTutor(id, content);
      setStatus(studentMessage.id, MessageStatus.Sended);
      setQuickReplies(reply.quickReplies);
      if (reply.topic) {
        setTopic(current => current || reply.topic);
      }
    } catch (err) {
      setStatus(studentMessage.id, MessageStatus.Failed);
    } finally {
      stream.current = null;
      setWaitingForTutor(false);
      setLoadingResponse(false);
    }
  };

  /**
   * Streams the answer, showing it one whole sentence at a time. If the
   * stream breaks, the partial answer is dropped and the question is sent
   * again the plain way.
   */
  const askTutor = async (id: string, content: string) => {
    const tutorMessage = textMessage('', TUTOR_ID);
    const buffer = new SentenceBuffer();
    const showText = (text: string, replace = false) => {
      if (!text) {
        return;
      }
      setWaitingForTutor(false);
      setMessages(old =>
        old.some(item => item.id === tutorMessage.id)
          ? old.map(item =>
              item.id === tutorMessage.id
                ? {...item, text: replace ? text : item.text + text}
                : item,
            )
          : [...old, {...tutorMessage, text}],
      );
    };

    const controller = new AbortController();
    stream.current = controller;
    setWaitingForTutor(true);
    try {
      const reply = await streamChatMessage(
        id,
        content,
        text => showText(buffer.push(text)),
        controller.signal,
      );
      showText(reply.answer, true);
      return reply;
    } catch (err) {
      if (controller.signal.aborted) {
        throw err;
      }
      setMessages(old => old.filter(item => item.id !== tutorMessage.id));
      setWaitingForTutor(true);
      const reply = await sendChatMessage(id, content);
      showText(reply.answer, true);
      return reply;
    }
  };

  const resendMessage = async (failed: Message) => {
    setMessages(old => old.filter(item => item.id !== failed.id));
    await sendMessage(failed.text);
  };

  const startNewConversation = () => {
    stream.current?.abort();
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
        waitingForTutor,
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
