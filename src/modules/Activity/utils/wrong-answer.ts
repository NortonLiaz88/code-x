import {t} from '../../../i18n';
import {TutorSubject} from '../../Chat/models/chat';
import {AnswerResult, Lesson} from '../models/lesson';

/** The topic agent's words about a wrong answer. */
export interface AgentExplanation {
  /** Whose shape is drawn beside the words. */
  agent: TutorSubject;
  /** The agent's name as the student reads it. */
  agentName: string;
  text: string;
}

export interface WrongAnswerFeedback {
  title: string;
  body: string;
  hint?: string;
  explanation?: AgentExplanation;
  /** True when the student may ask to see the right answer. */
  canSeeAnswer: boolean;
}

export interface ShownAnswerFeedback {
  title: string;
  body: string;
}

// The topics, as the API names them, that have an agent of their own.
const TOPIC_AGENTS = new Map<string, TutorSubject>([
  ['Arrays and Lists', 'data_structures'],
  ['Data Structures', 'data_structures'],
  ['Advanced Data Structures', 'data_structures'],
  ['Algorithm Complexity and Big O Notation', 'algorithms'],
  ['Recursion', 'recursion_dp'],
]);

/**
 * The agent that explains a lesson, by its topic. Every other topic, and
 * a lesson without one, has the Fundamentals agent.
 */
export const lessonAgent = (topic?: string): TutorSubject =>
  TOPIC_AGENTS.get(topic?.trim() ?? '') ?? 'fundamentals';

/**
 * What the student reads after a wrong answer, and when they may see the
 * right one. The owner decided these rules on 30 Dec 2026 (they replace
 * the first rule of issue #125, which never showed the answer). They live
 * here and nowhere else:
 *
 * - calm words ("not right yet"), no alarm and no score lost;
 * - the lesson's hint or tip, when the API sends one;
 * - the agent of the lesson's topic says why that choice is wrong, when
 *   the API sends an explanation for it;
 * - the student's selection stays on screen to edit and send again;
 * - the right answer is shown only when the student asks for it, and they
 *   can ask only when the API says so (`canSeeAnswer`, after three wrong
 *   answers). The app doesn't count the tries, and the answer arrives only
 *   through `revealAnswer` in the lesson service;
 * - a shown answer earns nothing: Continue goes back to the lesson path,
 *   where the next lesson is open, and not to the result screen.
 */
export function wrongAnswerFeedback(
  lesson: Lesson,
  graded?: Pick<AnswerResult, 'explanation' | 'canSeeAnswer'> | null,
): WrongAnswerFeedback {
  const hint = (lesson.hint ?? lesson.tip)?.trim();
  const text =
    typeof graded?.explanation === 'string' ? graded.explanation.trim() : '';
  const agent = lessonAgent(lesson.topic);
  return {
    title: t('lesson.result.notYet'),
    body: t(
      lesson.options_are_output
        ? 'lesson.result.notYetScreen'
        : 'lesson.result.notYetBody',
    ),
    hint: hint ? t('lesson.result.hint', {hint}) : undefined,
    explanation: text
      ? {agent, agentName: t(`chat.subject.${agent}.label`), text}
      : undefined,
    canSeeAnswer: graded?.canSeeAnswer === true,
  };
}

/** What the student reads once the right answer is on screen. */
export const shownAnswerFeedback = (): ShownAnswerFeedback => ({
  title: t('lesson.result.shown'),
  body: t('lesson.result.shownBody'),
});
