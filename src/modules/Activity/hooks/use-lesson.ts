import {useCallback, useEffect, useRef, useState} from 'react';
import {AccessibilityInfo} from 'react-native';

import {ActivityType} from '../../../enums';
import {feedback} from '../../../hooks/useFeedback';
import {t} from '../../../i18n';
import {Activity} from '../../../models/course';
import {useHome} from '../../Home/hooks/use-home';
import {AnswerResult, Lesson} from '../models/lesson';
import {fetchLesson, revealAnswer, sendAnswer} from '../service/lesson-service';
import {areCodeLines} from '../utils/code-ordering';
import {
  shownAnswerFeedback,
  WrongAnswerFeedback,
  wrongAnswerFeedback,
} from '../utils/wrong-answer';

/** Where the screen is: loading the lesson, failed, or showing it. */
export type LessonPhase = 'loading' | 'loadFailed' | 'unavailable' | 'ready';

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

// A lesson this screen can show has the type it expects, and lines to
// put in order or options to choose from.
const fits = (lesson: Lesson, type: ActivityType) =>
  (!lesson.template_name || lesson.template_name === type) &&
  (type === ActivityType.code_organization
    ? areCodeLines(lesson.code_lines)
    : !!lesson.alternatives &&
      Object.values(lesson.alternatives).some(
        option => typeof option === 'string' && option.trim(),
      ));

/**
 * Loads one lesson and grades the student's answers to it. Used by the
 * multiple choice, code completion and code ordering screens, which only
 * differ in how the answer is built.
 */
export function useLesson(activity: Activity, type: ActivityType): LessonState {
  const {course, fetchCourses} = useHome();
  const referenceId = activity.referenceId;
  // Read when needed instead of listed as a dependency: the course loading
  // late must not load the lesson a second time.
  const language = useRef(course?.language);
  language.current = course?.language ?? language.current;

  const [phase, setPhase] = useState<LessonPhase>('loading');
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [status, setStatus] = useState<AnswerStatus>('editing');
  const [result, setResult] = useState<AnswerResult | null>(null);
  const [wrong, setWrong] = useState<WrongAnswerFeedback | null>(null);
  const [canSeeAnswer, setCanSeeAnswer] = useState(false);
  const [revealStatus, setRevealStatus] = useState<RevealStatus>('idle');
  const [shownAnswer, setShownAnswer] = useState<string | null>(null);

  const mounted = useRef(true);
  // Only the latest load may change the screen.
  const loadId = useRef(0);
  // Set at once, unlike state, so a double tap sends one answer or asks
  // for the right one once, and the two never run together.
  const sending = useRef(false);
  // The second button is announced once, when it first appears.
  const offered = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const load = useCallback(async () => {
    const id = ++loadId.current;
    const current = () => mounted.current && id === loadId.current;
    setPhase('loading');
    try {
      // The path screen loads the course; this covers arriving without it.
      language.current ??= (await fetchCourses())?.language;
      if (!language.current) {
        throw new Error('No active course');
      }
      const loaded = await fetchLesson(language.current, referenceId);
      if (!current()) {
        return;
      }
      setLesson(loaded);
      setPhase(fits(loaded, type) ? 'ready' : 'unavailable');
    } catch {
      if (current()) {
        setPhase('loadFailed');
        announce(t('lesson.loadFailed'));
      }
    }
  }, [referenceId, type, fetchCourses]);

  useEffect(() => {
    load();
  }, [load]);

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
        const graded = await sendAnswer(courseLanguage, referenceId, response);
        feedback(graded.correct ? 'correct' : 'wrong');
        if (!mounted.current) {
          return;
        }
        if (graded.correct) {
          setResult(graded);
          setStatus('correct');
          announce(
            `${t('lesson.result.correct')} ${t('lesson.result.correctBody')}`,
          );
        } else {
          const said = wrongAnswerFeedback(lesson, graded);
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
      } catch {
        if (mounted.current) {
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
    [lesson, referenceId, status],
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
      } catch {
        // The answer, its message and the explanation stay as they were.
        if (mounted.current) {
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
    [lesson, referenceId, status, canSeeAnswer],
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
    reload: load,
    send,
    reveal,
    edited,
  };
}
