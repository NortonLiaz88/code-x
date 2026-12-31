import {useCallback, useEffect, useRef, useState} from 'react';
import {AccessibilityInfo} from 'react-native';

import {ActivityType} from '../../../enums';
import {t} from '../../../i18n';
import {Activity} from '../../../models/course';
import {useHome} from '../../Home/hooks/use-home';
import {Lesson} from '../models/lesson';
import {isGone} from '../../../utils/api-message';
import {fetchLesson} from '../service/lesson-service';
import {lessonFits} from '../utils/lesson-shape';
import {reportError, trackEvent} from '../../../services/monitoring';

/** Where the screen is: loading the lesson, failed, or showing it. */
export type LessonPhase =
  | 'loading'
  | 'loadFailed'
  | 'unavailable'
  | 'gone'
  | 'ready';

/**
 * Loads one lesson of the student's course, for every kind of lesson
 * screen. `language` is the course's, for the requests that follow.
 */
export function useLessonLoad(activity: Activity, type: ActivityType) {
  const {course, fetchCourses} = useHome();
  const referenceId = activity.referenceId;
  const topic = activity.topic;
  // Read when needed instead of listed as a dependency: the course loading
  // late must not load the lesson a second time.
  const language = useRef(course?.language);
  language.current = course?.language ?? language.current;

  const [phase, setPhase] = useState<LessonPhase>('loading');
  const [lesson, setLesson] = useState<Lesson | null>(null);

  const mounted = useRef(true);
  // Only the latest load may change the screen.
  const loadId = useRef(0);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // The lesson isn't there any more: trying again would never work.
  const leftCourse = useCallback(() => {
    setPhase('gone');
    AccessibilityInfo.announceForAccessibility(t('lesson.gone'));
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
      const fits = lessonFits(loaded, type);
      setPhase(fits ? 'ready' : 'unavailable');
      if (fits) {
        trackEvent('lesson_opened', {
          kind: type,
          unit: topic ?? 'none',
          language: language.current,
        });
      } else {
        AccessibilityInfo.announceForAccessibility(t('lesson.unavailable'));
      }
    } catch (err) {
      reportError(err, 'lesson.load');
      if (current()) {
        if (isGone(err)) {
          leftCourse();
          return;
        }
        setPhase('loadFailed');
        AccessibilityInfo.announceForAccessibility(t('lesson.loadFailed'));
      }
    }
  }, [referenceId, type, topic, fetchCourses, leftCourse]);

  useEffect(() => {
    load();
  }, [load]);

  return {
    phase,
    lesson,
    // The lesson says it once it loads; until then, the path's copy does.
    draft: (lesson?.status ?? activity.status) === 'draft',
    reload: load,
    leftCourse,
    language,
    mounted,
  };
}
