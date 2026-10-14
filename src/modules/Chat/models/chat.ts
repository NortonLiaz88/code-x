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
}

/** One row of GET /chat/sessions. */
export interface ChatConversation {
  referenceId: string;
  topic: string;
  scenario?: TutorScenario | '';
  subject?: TutorSubject | '';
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

/**
 * Groups conversations by topic. Topics are ordered by their most recent
 * conversation, and so are the conversations inside each topic.
 */
export const groupByTopic = (
  conversations: ChatConversation[],
): ConversationSection[] => {
  const byRecent = [...conversations].sort(
    (a, b) =>
      new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime(),
  );
  const sections = new Map<string, ChatConversation[]>();
  for (const conversation of byRecent) {
    const title = conversation.topic?.trim() || NO_TOPIC;
    sections.set(title, [...(sections.get(title) ?? []), conversation]);
  }
  return Array.from(sections.entries(), ([title, data]) => ({title, data}));
};
