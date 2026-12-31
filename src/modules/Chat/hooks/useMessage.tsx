import React, {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import NetInfo from '@react-native-community/netinfo';
import jwtDecode from 'jwt-decode';
import uuid from 'react-native-uuid';

import {feedback} from '../../../hooks/useFeedback';
import {Message, MessageStatus, MessageType} from '../../../models/message';
import {useAuthProvider} from '../../Auth/hooks/use-auth';
import {
  ChatConversation,
  ChatHistoryMessage,
  ChatReply,
  PICKABLE_SCENARIOS,
  pickableScenario,
  asSubject,
  TutorSubject,
} from '../models/chat';
import {
  getConversationMessages,
  ReportReason,
  reportAnswer as postReport,
  sendChatMessage,
  startChatSession,
  streamChatMessage,
} from '../service/chat-service';
import {
  assignConversation,
  classifySendError,
  isDraftConversation,
  loadQueue,
  newDraftConversation,
  QueuedQuestion,
  saveQueue,
  SendAborted,
} from '../utils/question-queue';
import {SentenceBuffer} from '../utils/sentence-buffer';
import {t} from '../../../i18n';
import {reportError, trackEvent} from '../../../services/monitoring';
import {apiMessage} from '../../../utils/api-message';
import {showToast} from '../../../utils/toast';

/** The longest question the API takes. */
export const MAX_QUESTION_LENGTH = 4000;

export const STUDENT_ID = 'student';
export const TUTOR_ID = 'tutor';

const GREETING = t('chat.greeting');

// How long to wait before asking again about a question the API is still
// answering from an earlier attempt.
// It takes 20 questions a minute from one student, and these count.
const BUSY_RETRY_MS = 5000;

const textMessage = (
  text: string,
  authorId: string,
  status?: MessageStatus,
  id: string = uuid.v4().toString(),
): Message => ({
  id,
  text,
  type: MessageType.Text,
  author: {id: authorId},
  createdAt: Date.now(),
  status,
});

const greeting = (): Message[] => [textMessage(GREETING, TUTOR_ID)];

// A tapped choice (agent or scenario), shown as the student's own message.
// It stays on the phone: only typed questions go to the tutor.
const choiceMessage = (label: string): Message =>
  textMessage(label, STUDENT_ID, MessageStatus.Sended);

type Pickable = (typeof PICKABLE_SCENARIOS)[number];

// Topics of the agent offered as quick replies after "understand a concept"
// or "practise". Without a picked agent, the fundamentals ones.
const starters = (scenario: Pickable, subject: TutorSubject | ''): string[] =>
  scenario === 'concept' || scenario === 'practice'
    ? [1, 2, 3].map(n =>
        t(`chat.subject.${subject || 'fundamentals'}.starter${n}` as any),
      )
    : [];

/** Messages from GET /chat/sessions/:id/messages, as the chat shows them. */
export const toChatMessages = (history: ChatHistoryMessage[]): Message[] =>
  history.map(item =>
    item.role === 'user'
      ? textMessage(item.content, STUDENT_ID, MessageStatus.Sended)
      : {...textMessage(item.content, TUTOR_ID), generated: true},
  );

/**
 * The student's question just before `answer`, to send with a report.
 * Undefined when the answer opens the conversation.
 */
export const questionBefore = (
  messages: Message[],
  answer: Message,
): string | undefined => {
  const index = messages.findIndex(item => item.id === answer.id);
  return messages
    .slice(0, Math.max(index, 0))
    .reverse()
    .find(item => item.author.id === STUDENT_ID)?.text;
};

/** The quick replies of the tutor's last message, if it was the last one. */
export const lastQuickReplies = (history: ChatHistoryMessage[]): string[] => {
  const last = history[history.length - 1];
  return last?.role === 'assistant' ? last.quickReplies ?? [] : [];
};

/** Questions of one conversation still waiting, as the chat shows them. */
export const waitingMessages = (
  queue: QueuedQuestion[],
  conversation: string,
): Message[] =>
  queue
    .filter(item => item.conversation === conversation)
    .map(item => ({
      ...textMessage(item.text, STUDENT_ID, MessageStatus.Waiting, item.id),
      createdAt: item.createdAt,
    }));

// The queue is kept per account, so a shared phone never mixes them up.
const queueOwner = (token: string | null): string | null => {
  if (!token) {
    return null;
  }
  try {
    const id = jwtDecode<{payload?: {id?: number}}>(token)?.payload?.id;
    return id ? String(id) : null;
  } catch {
    return null;
  }
};

const today = () => new Date().toDateString();

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

interface ChatProviderProps {
  children: ReactNode;
}

interface ChatContextData {
  referenceId: string | null;
  topic: string;
  // The scenario shown in the header: the student's pick, or the one the
  // tutor read from the conversation. '' when there is none yet.
  scenario: Pickable | '';
  // The subject agent of the conversation: the student's pick, or the one the
  // tutor read. '' when there is none yet.
  subject: TutorSubject | '';
  // The agent the tutor pointed to when the question was not its subject.
  suggestedSubject: TutorSubject | '';
  // True while a new chat can still pick a subject, and then a scenario.
  canPickSubject: boolean;
  canPickScenario: boolean;
  messages: Message[];
  quickReplies: string[];
  currentMessage: string;
  online: boolean;
  loadingResponse: boolean;
  waitingForTutor: boolean;
  loadingConversation: boolean;
  /** Questions left today, once there are few. */
  questionsLeft?: number;
  setCurrentMessage: (value: string) => void;
  sendMessage: (text?: string) => Promise<void>;
  resendMessage: (failed: Message) => Promise<void>;
  /** Reports one of the tutor's answers in the conversation on screen. */
  reportAnswer: (answer: Message, reason: ReportReason) => Promise<void>;
  pickScenario: (scenario: Pickable) => void;
  pickSubject: (subject: TutorSubject) => void;
  openSuggestedSubject: () => void;
  startNewConversation: () => void;
  openConversation: (conversation: ChatConversation) => Promise<void>;
}

export const ChatContext = createContext({} as ChatContextData);

const ChatProvider: React.FC<ChatProviderProps> = ({
  children,
}: ChatProviderProps) => {
  const [referenceId, setReferenceId] = useState<string | null>(null);
  const [topic, setTopic] = useState('');
  const [scenario, setScenario] = useState<Pickable | ''>('');
  // Sent with every question of the conversation once the student picks it.
  const [picked, setPicked] = useState<Pickable | ''>('');
  // True once the conversation has a question; the pickers go away then.
  const [asked, setAsked] = useState(false);
  const [subject, setSubject] = useState<TutorSubject | ''>('');
  // Sent with every question of the conversation once the student picks it.
  const [pickedSubject, setPickedSubject] = useState<TutorSubject | ''>('');
  const [suggestedSubject, setSuggestedSubject] = useState<TutorSubject | ''>(
    '',
  );
  const [messages, setMessages] = useState<Message[]>(greeting);
  const [quickReplies, setQuickReplies] = useState<string[]>([]);
  const [currentMessage, setCurrentMessage] = useState('');
  const [online, setOnline] = useState(true);
  const [loadingResponse, setLoadingResponse] = useState(false);
  // True until the first piece of the tutor's answer is on screen.
  const [waitingForTutor, setWaitingForTutor] = useState(false);
  const [loadingConversation, setLoadingConversation] = useState(false);
  // Of the student, not of the conversation, and only for the day it was said.
  const [left, setLeft] = useState<{count?: number; day: string}>();
  const {token} = useAuthProvider();

  // The conversation on screen: its referenceId, or a draft key until the
  // first question creates its session.
  const conversation = useRef(newDraftConversation());
  const queue = useRef<QueuedQuestion[]>([]);
  const owner = useRef<string | null>(null);
  const flushing = useRef(false);
  const stream = useRef<AbortController | null>(null);

  const setStatus = (id: string, status: MessageStatus, failure?: string) =>
    setMessages(old =>
      old.map(item => (item.id === id ? {...item, status, failure} : item)),
    );

  const updateQueue = (next: QueuedQuestion[]) => {
    queue.current = next;
    if (owner.current) {
      saveQueue(owner.current, next);
    }
  };

  const showConversation = (key: string) => {
    conversation.current = key;
    setReferenceId(isDraftConversation(key) ? null : key);
  };

  /**
   * Streams the answer, showing it one whole sentence at a time. If the
   * stream breaks, the partial answer is dropped and the question is sent
   * again the plain way; its clientMessageId keeps it from being answered
   * twice.
   */
  const askTutor = async (
    id: string,
    question: QueuedQuestion,
  ): Promise<ChatReply> => {
    const tutorMessage = textMessage('', TUTOR_ID);
    const buffer = new SentenceBuffer();
    // `whole` is the full answer, which replaces the streamed sentences;
    // only then can the student report it.
    const showText = (text: string, whole = false) => {
      if (!text) {
        return;
      }
      setWaitingForTutor(false);
      const generated = whole || undefined;
      setMessages(old =>
        old.some(item => item.id === tutorMessage.id)
          ? old.map(item =>
              item.id === tutorMessage.id
                ? {...item, text: whole ? text : item.text + text, generated}
                : item,
            )
          : [...old, {...tutorMessage, text, generated}],
      );
    };

    const controller = new AbortController();
    stream.current = controller;
    setWaitingForTutor(true);
    try {
      const reply = await streamChatMessage(
        id,
        question.text,
        text => showText(buffer.push(text)),
        controller.signal,
        question.id,
        question.scenario,
        question.subject,
      );
      showText(reply.answer, true);
      return reply;
    } catch (err) {
      if (controller.signal.aborted) {
        throw new SendAborted();
      }
      // The other route would only say the same.
      if (classifySendError(err) === 'busy') {
        throw err;
      }
      setMessages(old => old.filter(item => item.id !== tutorMessage.id));
      setWaitingForTutor(true);
      const reply = await sendChatMessage(
        id,
        question.text,
        question.id,
        question.scenario,
        question.subject,
      );
      if (controller.signal.aborted) {
        throw new SendAborted();
      }
      showText(reply.answer, true);
      return reply;
    } finally {
      stream.current = null;
      setWaitingForTutor(false);
    }
  };

  /**
   * Sends the waiting questions in the order they were asked. Stops when the
   * connection is gone; the next reconnect starts it again. A question from
   * a conversation that is no longer on screen is answered in the
   * background and shows up when that conversation is opened.
   */
  const flush = async () => {
    if (flushing.current) {
      return;
    }
    flushing.current = true;
    try {
      while (queue.current.length) {
        const question = queue.current[0];
        const onScreen = question.conversation === conversation.current;

        if (onScreen) {
          setStatus(question.id, MessageStatus.Pending);
          setLoadingResponse(true);
        }
        try {
          let id = question.conversation;
          if (isDraftConversation(id)) {
            // The session is created with the first question, so empty
            // chats never show up in the history.
            const draft = id;
            id = await startChatSession();
            trackEvent('tutor_conversation_started', {});
            updateQueue(assignConversation(queue.current, draft, id));
            if (conversation.current === draft) {
              showConversation(id);
            }
          }

          const reply = onScreen
            ? await askTutor(id, question)
            : await sendChatMessage(
                id,
                question.text,
                question.id,
                question.scenario,
                question.subject,
              );

          updateQueue(queue.current.filter(item => item.id !== question.id));
          setLeft({count: reply.questionsLeft, day: today()});
          if (conversation.current === id) {
            setStatus(question.id, MessageStatus.Sended);
            feedback('messageReceived');
            setQuickReplies(reply.quickReplies);
            if (reply.topic) {
              setTopic(current => current || reply.topic);
            }
            const answered = pickableScenario(reply.scenario);
            if (answered) {
              setScenario(answered);
            }
            if (reply.subject) {
              setSubject(reply.subject);
            }
            setSuggestedSubject(reply.suggestedSubject);
          }
        } catch (err) {
          const outcome = classifySendError(err);
          if (outcome === 'failed') {
            reportError(err, 'chat.send');
          }
          if (outcome === 'offline') {
            setStatus(question.id, MessageStatus.Waiting);
            break;
          }
          if (outcome === 'busy') {
            await wait(BUSY_RETRY_MS);
          } else if (outcome === 'failed') {
            updateQueue(queue.current.filter(item => item.id !== question.id));
            setStatus(question.id, MessageStatus.Failed, apiMessage(err));
          }
        } finally {
          if (onScreen) {
            setLoadingResponse(false);
          }
        }
      }
    } finally {
      flushing.current = false;
    }
  };

  const sendMessage = async (text?: string) => {
    const content = (text ?? currentMessage).trim();
    if (!content || loadingResponse) {
      return;
    }
    // The API refuses it. Said before sending, so the text stays in the
    // field, where the student can shorten it.
    if (content.length > MAX_QUESTION_LENGTH) {
      showToast({
        type: 'error',
        title: t('chat.tooLongTitle'),
        message: t('chat.tooLong', {
          max: MAX_QUESTION_LENGTH,
          count: content.length,
        }),
      });
      return;
    }

    const question: QueuedQuestion = {
      id: uuid.v4().toString(),
      text: content,
      conversation: conversation.current,
      createdAt: Date.now(),
      ...(picked ? {scenario: picked} : {}),
      ...(pickedSubject ? {subject: pickedSubject} : {}),
    };
    setMessages(old => [
      ...old,
      textMessage(
        content,
        STUDENT_ID,
        online ? MessageStatus.Pending : MessageStatus.Waiting,
        question.id,
      ),
    ]);
    feedback('messageSent');
    setCurrentMessage('');
    setQuickReplies([]);
    setSuggestedSubject('');
    setAsked(true);
    updateQueue([...queue.current, question]);

    if (online) {
      await flush();
    }
  };

  const reportAnswer = async (answer: Message, reason: ReportReason) => {
    if (!referenceId) {
      throw new Error('No conversation to report from');
    }
    await postReport(referenceId, {
      reason,
      answer: answer.text,
      question: questionBefore(messages, answer),
    });
  };

  const resendMessage = async (failed: Message) => {
    setMessages(old => old.filter(item => item.id !== failed.id));
    await sendMessage(failed.text);
  };

  /**
   * The tutor asks for what that scenario needs (a concept, code, an error,
   * an exercise statement), and every question after it carries the pick.
   * Nothing is sent until the student writes.
   */
  const pickScenario = (choice: Pickable) => {
    setPicked(choice);
    setScenario(choice);
    setMessages(old => [
      ...old,
      choiceMessage(t(`chat.scenario.${choice}.label`)),
      textMessage(t(`chat.scenario.${choice}.prompt`), TUTOR_ID),
    ]);
    setQuickReplies(starters(choice, pickedSubject));
  };

  /**
   * The agent introduces itself, then the student picks a scenario. Every
   * question after it carries the subject. Nothing is sent until the
   * student writes.
   */
  const pickSubject = (choice: TutorSubject) => {
    setPickedSubject(choice);
    setSubject(choice);
    setMessages(old => [
      ...old,
      choiceMessage(t(`chat.subject.${choice}.label`)),
      textMessage(t(`chat.subject.${choice}.prompt`), TUTOR_ID),
    ]);
    setQuickReplies([]);
  };

  const startNewConversation = () => {
    stream.current?.abort();
    showConversation(newDraftConversation());
    setTopic('');
    setScenario('');
    setPicked('');
    setAsked(false);
    setSubject('');
    setPickedSubject('');
    setSuggestedSubject('');
    setMessages(greeting());
    setQuickReplies([]);
    setCurrentMessage('');
  };

  const openConversation = async (selected: ChatConversation) => {
    setLoadingConversation(true);
    try {
      const history = await getConversationMessages(selected.referenceId);
      stream.current?.abort();
      showConversation(selected.referenceId);
      setTopic(selected.topic);
      // The tutor's session keeps the scenario, so it isn't sent again.
      setScenario(pickableScenario(selected.scenario));
      setPicked('');
      setSubject(asSubject(selected.subject));
      setPickedSubject('');
      setSuggestedSubject('');
      setMessages([
        ...toChatMessages(history),
        ...waitingMessages(queue.current, selected.referenceId),
      ]);
      setQuickReplies(lastQuickReplies(history));
      setCurrentMessage('');
    } finally {
      setLoadingConversation(false);
    }
  };

  /**
   * Opens a new chat with the agent the tutor pointed to, with the student's
   * last question ready in the input to send again.
   */
  const openSuggestedSubject = () => {
    if (!suggestedSubject) {
      return;
    }
    const question =
      [...messages].reverse().find(item => item.author.id === STUDENT_ID)
        ?.text ?? '';
    startNewConversation();
    pickSubject(suggestedSubject);
    setCurrentMessage(question);
  };

  // A new choice is offered only before the student writes anything.
  const fresh = !referenceId && !loadingResponse && !asked;

  // A new login never sees the previous account's conversation, but gets
  // back the questions it left waiting, on the conversation they belong to.
  // The token itself changes every hour, with the same student in the chat.
  const account = queueOwner(token);
  const person = account ?? token;
  useEffect(() => {
    let cancelled = false;
    startNewConversation();
    owner.current = account;
    queue.current = [];
    setLeft(undefined);

    const restore = async () => {
      if (!owner.current) {
        return;
      }
      const saved = await loadQueue(owner.current);
      if (cancelled || !saved.length) {
        return;
      }
      queue.current = saved;
      const last = saved[saved.length - 1].conversation;
      let history: ChatHistoryMessage[] = [];
      if (!isDraftConversation(last)) {
        history = await getConversationMessages(last).catch(() => []);
      }
      if (cancelled) {
        return;
      }
      showConversation(last);
      setAsked(true);
      setMessages([
        ...(history.length ? toChatMessages(history) : greeting()),
        ...waitingMessages(saved, last),
      ]);
      flush();
    };
    restore();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [person]);

  // Waiting questions go out as soon as the connection is back.
  useEffect(
    () =>
      NetInfo.addEventListener(state => {
        const connected =
          state.isConnected !== false && state.isInternetReachable !== false;
        setOnline(connected);
        if (connected) {
          flush();
        }
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  return (
    <ChatContext.Provider
      value={{
        referenceId,
        topic,
        scenario,
        subject,
        suggestedSubject,
        canPickSubject: fresh && !pickedSubject,
        canPickScenario: fresh && !!pickedSubject && !picked,
        messages,
        quickReplies,
        currentMessage,
        online,
        loadingResponse,
        waitingForTutor,
        loadingConversation,
        questionsLeft: left?.day === today() ? left.count : undefined,
        setCurrentMessage,
        sendMessage,
        resendMessage,
        reportAnswer,
        pickScenario,
        pickSubject,
        openSuggestedSubject,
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
