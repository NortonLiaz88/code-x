/**
 * What the student wants to do, so the tutor answers the right way (see the
 * tutor's src/infra/llm/scenarios.py). The student picks one of the first
 * five; the tutor uses `general` for anything else.
 */
export const PICKABLE_SCENARIOS = [
  'concept',
  'read_code',
  'fix_error',
  'plan',
  'practice',
] as const;
export type TutorScenario = (typeof PICKABLE_SCENARIOS)[number] | 'general';

/** A scenario the app knows, or '' (also for `general`, which shows no label). */
export const pickableScenario = (
  value: unknown,
): (typeof PICKABLE_SCENARIOS)[number] | '' =>
  PICKABLE_SCENARIOS.includes(value as any) ? (value as any) : '';

/**
 * The tutor's subject agents (see the tutor's src/infra/llm/subjects.py).
 * Each one teaches only its subject; `fundamentals` is the default.
 */
export const TUTOR_SUBJECTS = [
  'fundamentals',
  'data_structures',
  'algorithms',
  'recursion_dp',
] as const;
export type TutorSubject = (typeof TUTOR_SUBJECTS)[number];

/** A subject the app knows, or ''. */
export const asSubject = (value: unknown): TutorSubject | '' =>
  TUTOR_SUBJECTS.includes(value as any) ? (value as any) : '';

/** Reply to POST /chat/send-message. */
export interface ChatReply {
  answer: string;
  quickReplies: string[];
  topic: string;
  scenario: TutorScenario | '';
  subject: TutorSubject | '';
  // Set when the question belongs to another agent: the tutor only points
  // there, and the app offers a new chat with that agent.
  suggestedSubject: TutorSubject | '';
  /** Questions left today: the API says it only from 10 down. */
  questionsLeft?: number;
}

/** One row of GET /chat/sessions. */
export interface ChatConversation {
  referenceId: string;
  topic: string;
  scenario?: TutorScenario | '';
  subject?: TutorSubject | '';
  /** The student's first message on one line, '' when unknown. */
  preview?: string;
  createdAt: string;
  lastMessageAt: string;
}

/** One message of GET /chat/sessions/:referenceId/messages. */
export interface ChatHistoryMessage {
  role: 'user' | 'assistant';
  content: string;
  quickReplies: string[];
}

export interface ConversationSection {
  title: string;
  data: ChatConversation[];
}

export const NO_TOPIC = 'Sem tema';

const MONTHS = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

const dayKey = (date: Date) =>
  `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

/**
 * The heading of a day in the conversation list: "Hoje", "Ontem", or the
 * date in words ("19 de outubro"), with the year when it is not this one.
 */
export const dayLabel = (date: Date, now: Date = new Date()): string => {
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (dayKey(date) === dayKey(now)) {
    return 'Hoje';
  }
  if (dayKey(date) === dayKey(yesterday)) {
    return 'Ontem';
  }
  const words = `${date.getDate()} de ${MONTHS[date.getMonth()]}`;
  return date.getFullYear() === now.getFullYear()
    ? words
    : `${words} de ${date.getFullYear()}`;
};

/**
 * Groups conversations by the day of their last message, newest day first
 * and newest conversation first inside each day.
 */
export const groupByDay = (
  conversations: ChatConversation[],
  now: Date = new Date(),
): ConversationSection[] => {
  const byRecent = [...conversations].sort(
    (a, b) =>
      new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime(),
  );
  const sections = new Map<string, ChatConversation[]>();
  for (const conversation of byRecent) {
    const title = dayLabel(new Date(conversation.lastMessageAt), now);
    sections.set(title, [...(sections.get(title) ?? []), conversation]);
  }
  return Array.from(sections.entries(), ([title, data]) => ({title, data}));
};

/** A row's main line: what the student asked, else the topic. */
export const conversationTitle = (conversation: ChatConversation): string =>
  conversation.preview?.trim() || conversation.topic?.trim() || NO_TOPIC;
