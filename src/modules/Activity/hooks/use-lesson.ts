import {useCallback, useEffect, useRef, useState} from 'react';
import {AccessibilityInfo} from 'react-native';

import {ActivityType} from '../../../enums';
import {feedback} from '../../../hooks/useFeedback';
import {t} from '../../../i18n';
import {Activity} from '../../../models/course';
import {useHome} from '../../Home/hooks/use-home';
import {AnswerResult, Lesson} from '../models/lesson';
import {fetchLesson, sendAnswer} from '../service/lesson-service';
import {wrongAnswerFeedback} from '../utils/wrong-answer';

/** Where the screen is: loading the lesson, failed, or showing it. */
export type LessonPhase = 'loading' | 'loadFailed' | 'unavailable' | 'ready';

/**
 * Where the answer is. After `notYet` or `sendFailed` the student edits
 * and sends again; `correct` is final.
 */
export type AnswerStatus =
  | 'editing'
  | 'sending'
  | 'sendFailed'
  | 'notYet'
  | 'correct';

export interface LessonState {
  phase: LessonPhase;
  lesson: Lesson | null;
  status: AnswerStatus;
  /** The graded answer, once it is right. */
  result: AnswerResult | null;
  /** True while the answer can't be changed: being sent, or already right. */
  locked: boolean;
  reload: () => void;
  send: (response: string) => void;
  /** Call when the student changes the answer: it clears the last message. */
  edited: () => void;
}

const announce = (message: string) =>
  AccessibilityInfo.announceForAccessibility(message);

// A lesson this screen can show has the type it expects and options.
const fits = (lesson: Lesson, type: ActivityType) =>
  (!lesson.template_name || lesson.template_name === type) &&
  !!lesson.alternatives &&
  Object.values(lesson.alternatives).some(
    option => typeof option === 'string' && option.trim(),
  );

/**
 * Loads one lesson and grades the student's answers to it. Used by the
 * multiple choice and the code completion screens, which only differ in
 * how the answer is built.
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

  const mounted = useRef(true);
  // Only the latest load may change the screen.
  const loadId = useRef(0);
  // Set at once, unlike state, so a double tap sends one answer.
  const sending = useRef(false);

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
        status === 'correct'
      ) {
        return;
      }
      sending.current = true;
      setStatus('sending');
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
          setStatus('notYet');
          const {title, body, hint} = wrongAnswerFeedback(lesson);
          announce([title, hint, body].filter(Boolean).join(' '));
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

  const edited = useCallback(() => {
    setStatus(current =>
      current === 'notYet' || current === 'sendFailed' ? 'editing' : current,
    );
  }, []);

  return {
    phase,
    lesson,
    status,
    result,
    locked: status === 'sending' || status === 'correct',
    reload: load,
    send,
    edited,
  };
}
