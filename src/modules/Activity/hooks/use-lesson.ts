import {useCallback, useRef, useState} from 'react';
import {AccessibilityInfo} from 'react-native';

import {ActivityType} from '../../../enums';
import {feedback} from '../../../hooks/useFeedback';
import {t} from '../../../i18n';
import {isGone} from '../../../utils/api-message';
import {Activity} from '../../../models/course';
import {AnswerResult, Lesson} from '../models/lesson';
import {revealAnswer, sendAnswer} from '../service/lesson-service';
import {LessonPhase, useLessonLoad} from './use-lesson-load';
import {
  shownAnswerFeedback,
  WrongAnswerFeedback,
  wrongAnswerFeedback,
} from '../utils/wrong-answer';
import {reportError, trackEvent} from '../../../services/monitoring';

/**
 * Where the answer is. After `notYet` or `sendFailed` the student edits
 * and sends again; `correct` and `shown` (the student asked to see the
 * right answer) are final.
 */
export type AnswerStatus =
  | 'editing'
  | 'sending'
  | 'sendFailed'
  | 'notYet'
  | 'correct'
  | 'shown';

/** Asking the API for the right answer: not asked, waiting, or failed. */
type RevealStatus = 'idle' | 'asking' | 'failed';

export interface LessonState {
  phase: LessonPhase;
  lesson: Lesson | null;
  /** True for a lesson no teacher has reviewed yet. */
  draft: boolean;
  status: AnswerStatus;
  /** The graded answer, once it is right. */
  result: AnswerResult | null;
  /** What to say about the last answer, while it stands and was wrong. */
  wrong: WrongAnswerFeedback | null;
  /**
   * True once the API lets the student ask for the right answer. It stays
   * true while they edit: they may go on trying.
   */
  canSeeAnswer: boolean;
  /** True while the right answer is being asked for. */
  revealing: boolean;
  /** True when asking for the right answer failed; an edit clears it. */
  revealFailed: boolean;
  /** The right answer, once the student asked for it and it arrived. */
  shownAnswer: string | null;
  /**
   * True while the answer can't be changed: being sent, being replaced
   * by the right one, already right, or shown.
   */
  locked: boolean;
  reload: () => void;
  send: (response: string) => void;
  /**
   * Asks for the right answer. `spoken` turns it into what a screen
   * reader says, for answers made of symbols.
   */
  reveal: (spoken?: (answer: string) => string) => void;
  /** Call when the student changes the answer: it clears the last message. */
  edited: () => void;
}

const announce = (message: string) =>
  AccessibilityInfo.announceForAccessibility(message);

/**
 * Loads one lesson and grades the student's answers to it. Used by the
 * multiple choice, code completion and code ordering screens, which only
 * differ in how the answer is built.
 */
export function useLesson(activity: Activity, type: ActivityType): LessonState {
  const {phase, lesson, draft, reload, leftCourse, language, mounted} =
    useLessonLoad(activity, type);
  const referenceId = activity.referenceId;

  const [status, setStatus] = useState<AnswerStatus>('editing');
  const [result, setResult] = useState<AnswerResult | null>(null);
  const [wrong, setWrong] = useState<WrongAnswerFeedback | null>(null);
  const [canSeeAnswer, setCanSeeAnswer] = useState(false);
  const [revealStatus, setRevealStatus] = useState<RevealStatus>('idle');
  const [shownAnswer, setShownAnswer] = useState<string | null>(null);

  // Set at once, unlike state, so a double tap sends one answer or asks
  // for the right one once, and the two never run together.
  const sending = useRef(false);
  // The second button is announced once, when it first appears.
  const offered = useRef(false);
  // How many answers were graded, to tell "right the first time".
  const graded = useRef(0);
  const topic = activity.topic;
  const finished = useCallback(
    (outcome: 'first_try' | 'later_try' | 'answer_shown') =>
      trackEvent('lesson_finished', {
        kind: type,
        unit: topic ?? 'none',
        outcome,
      }),
    [type, topic],
  );

  const send = useCallback(
    async (response: string) => {
      const courseLanguage = language.current;
      if (
        sending.current ||
        !lesson ||
        !courseLanguage ||
        status === 'correct' ||
        status === 'shown'
      ) {
        return;
      }
      sending.current = true;
      setStatus('sending');
      setRevealStatus('idle');
      try {
        const answer = await sendAnswer(courseLanguage, referenceId, response);
        feedback(answer.correct ? 'correct' : 'wrong');
        graded.current += 1;
        if (answer.correct) {
          finished(graded.current === 1 ? 'first_try' : 'later_try');
        }
        if (!mounted.current) {
          return;
        }
        if (answer.correct) {
          setResult(answer);
          setStatus('correct');
          announce(
            `${t('lesson.result.correct')} ${t('lesson.result.correctBody')}`,
          );
        } else {
          const said = wrongAnswerFeedback(lesson, answer);
          setWrong(said);
          setCanSeeAnswer(said.canSeeAnswer);
          setStatus('notYet');
          const {title, body, hint, explanation} = said;
          // One announcement, so no part cuts another short.
          const newButton = said.canSeeAnswer && !offered.current;
          offered.current = said.canSeeAnswer;
          announce(
            [
              title,
              hint,
              explanation &&
                t('lesson.explanation.spoken', {
                  agent: explanation.agentName,
                  text: explanation.text,
                }),
              body,
              newButton && t('lesson.result.canSeeAnswer'),
            ]
              .filter(Boolean)
              .join(' '),
          );
        }
      } catch (err) {
        reportError(err, 'lesson.answer');
        if (mounted.current && isGone(err)) {
          leftCourse();
        } else if (mounted.current) {
          setStatus('sendFailed');
          announce(
            `${t('lesson.result.sendFailedTitle')} ${t(
              'lesson.result.sendFailed',
            )}`,
          );
        }
      } finally {
        sending.current = false;
      }
    },
    [lesson, referenceId, status, language, mounted, finished, leftCourse],
  );

  const reveal = useCallback(
    async (spoken: (answer: string) => string = answer => answer) => {
      const courseLanguage = language.current;
      if (
        sending.current ||
        !lesson ||
        !courseLanguage ||
        !canSeeAnswer ||
        status === 'correct' ||
        status === 'shown'
      ) {
        return;
      }
      sending.current = true;
      setRevealStatus('asking');
      try {
        const answer = await revealAnswer(courseLanguage, referenceId);
        finished('answer_shown');
        if (!mounted.current) {
          return;
        }
        feedback('answerShown');
        setShownAnswer(answer);
        setWrong(null);
        setRevealStatus('idle');
        setStatus('shown');
        const {title, body} = shownAnswerFeedback();
        announce(`${title} ${spoken(answer)}. ${body}`);
      } catch (err) {
        reportError(err, 'lesson.reveal');
        // The answer, its message and the explanation stay as they were.
        if (mounted.current && isGone(err)) {
          leftCourse();
        } else if (mounted.current) {
          setRevealStatus('failed');
          announce(
            `${t('lesson.result.revealFailedTitle')} ${t(
              'lesson.result.revealFailed',
            )}`,
          );
        }
      } finally {
        sending.current = false;
      }
    },
    [
      lesson,
      referenceId,
      status,
      canSeeAnswer,
      language,
      mounted,
      finished,
      leftCourse,
    ],
  );

  const edited = useCallback(() => {
    setStatus(current =>
      current === 'notYet' || current === 'sendFailed' ? 'editing' : current,
    );
    setRevealStatus(current => (current === 'failed' ? 'idle' : current));
  }, []);

  return {
    phase,
    lesson,
    draft,
    status,
    result,
    wrong: status === 'notYet' ? wrong : null,
    canSeeAnswer,
    revealing: revealStatus === 'asking',
    revealFailed: revealStatus === 'failed',
    shownAnswer: status === 'shown' ? shownAnswer : null,
    locked:
      status === 'sending' ||
      status === 'correct' ||
      status === 'shown' ||
      revealStatus === 'asking',
    reload,
    send,
    reveal,
    edited,
  };
}
