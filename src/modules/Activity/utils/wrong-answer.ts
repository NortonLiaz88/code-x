import {t} from '../../../i18n';
import {Lesson} from '../models/lesson';

export interface WrongAnswerFeedback {
  title: string;
  body: string;
  hint?: string;
}

/**
 * What the student reads after a wrong answer. This rule was decided for
 * issue #125 and the owner may revise it, so it lives here and nowhere
 * else:
 *
 * - calm words ("not right yet"), no alarm and no score lost;
 * - the lesson's hint or tip, when the API sends one;
 * - never the right answer: the lesson service drops `correctAnswer`
 *   before it reaches a screen, so showing it means changing both files;
 * - the student's selection stays on screen to edit and send again.
 */
export function wrongAnswerFeedback(lesson: Lesson): WrongAnswerFeedback {
  const hint = (lesson.hint ?? lesson.tip)?.trim();
  return {
    title: t('lesson.result.notYet'),
    body: t('lesson.result.notYetBody'),
    hint: hint ? t('lesson.result.hint', {hint}) : undefined,
  };
}
