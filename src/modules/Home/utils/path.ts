import {ActivityType, CourseLevel} from '../../../enums';
import {t} from '../../../i18n';
import {Activity, Course} from '../../../models/course';
import {translateConcepts} from '../../../utils/programming';

/**
 * Where a lesson stands for the student. `current` is the one to do next:
 * the first that is open and not finished. `open` is any other open one,
 * which only happens when a course's order changed after the student
 * went past it.
 */
export type LessonStatus = 'done' | 'current' | 'open' | 'locked';

export interface PathLesson {
  activity: Activity;
  /** Its place in the whole course, from 1: "Lição 8". */
  number: number;
  status: LessonStatus;
}

/** A run of consecutive lessons with the same topic. */
export interface PathSection {
  /** The id of its first lesson: stable while the course is. */
  key: string;
  /** The translated topic, or null when its lessons have none. */
  title: string | null;
  lessons: PathLesson[];
  finished: number;
}

export interface LearningPath {
  sections: PathSection[];
  total: number;
  finished: number;
  current: PathLesson | null;
  /** True when the course has lessons and every one is finished. */
  allDone: boolean;
  /** True when a lesson of the course is a draft no teacher reviewed. */
  hasDrafts: boolean;
}

// A lesson whose answer was shown is finished too: it opened the next.
const isDone = (activity: Activity) =>
  !!activity.finished || !!activity.revealed;

const topicOf = (activity: Activity) => activity.topic?.trim() || null;

/**
 * The course's lessons as the path shows them, in the order the API
 * sends: numbered through the whole course and grouped by topic. A topic
 * that comes back later starts a new section, so the order never changes.
 */
export function buildPath(activities: Activity[] = []): LearningPath {
  const sections: PathSection[] = [];
  let current: PathLesson | null = null;
  let finished = 0;
  let topic: string | null = null;

  activities.forEach((activity, index) => {
    const done = isDone(activity);
    const status: LessonStatus = done
      ? 'done'
      : !activity.enabled
      ? 'locked'
      : current
      ? 'open'
      : 'current';
    const lesson: PathLesson = {activity, number: index + 1, status};
    if (status === 'current') {
      current = lesson;
    }
    finished += done ? 1 : 0;

    const lessonTopic = topicOf(activity);
    let section = sections[sections.length - 1];
    if (!section || lessonTopic !== topic) {
      topic = lessonTopic;
      section = {
        key: String(activity.id),
        title: lessonTopic && translateConcepts(lessonTopic),
        lessons: [],
        finished: 0,
      };
      sections.push(section);
    }
    section.lessons.push(lesson);
    section.finished += done ? 1 : 0;
  });

  const total = activities.length;
  return {
    sections,
    total,
    finished,
    current,
    allDone: total > 0 && finished === total,
    hasDrafts: activities.some(activity => activity.status === 'draft'),
  };
}

/**
 * The course once a lesson was answered right, as the API will send it
 * on the next load: that lesson finished and the one after it open. The
 * result screen uses it to name the next lesson without waiting. The
 * same course comes back when there is nothing to change.
 */
export function withLessonFinished(course: Course, activityId: number): Course {
  const activities = course.activities ?? [];
  const index = activities.findIndex(activity => activity.id === activityId);
  const after = activities[index + 1];
  if (index < 0 || (activities[index]!.finished && (!after || after.enabled))) {
    return course;
  }
  return {
    ...course,
    activities: activities.map((activity, place) =>
      place === index
        ? {...activity, finished: true, enabled: true}
        : place === index + 1
        ? {...activity, enabled: true}
        : activity,
    ),
  };
}

/**
 * The path as it will be once this lesson is finished, worked out from
 * the course in memory, so a screen knows where to go next without
 * waiting for the course to load again. It is empty for a lesson that
 * isn't in the course: a current lesson could then be this very one.
 */
export const pathAfter = (course: Course | null, activityId: number) =>
  buildPath(
    course?.activities?.some(activity => activity.id === activityId)
      ? withLessonFinished(course, activityId).activities
      : [],
  );

/** The lesson that follows this one in the course, when it is open. */
export function lessonAfter(
  path: LearningPath,
  activityId: number,
): PathLesson | null {
  const lessons = path.sections.flatMap(section => section.lessons);
  const index = lessons.findIndex(lesson => lesson.activity.id === activityId);
  const next = index < 0 ? undefined : lessons[index + 1];
  return next && next.status !== 'locked' ? next : null;
}

/** "7 de 15 lições concluídas", and "1 de 1 lição concluída". */
export const courseProgressText = (finished: number, total: number) =>
  t(total === 1 ? 'path.progressOne' : 'path.progressMany', {finished, total});

/** A section's count, after its title: "2 de 5 concluídas". */
export const sectionProgressText = (finished: number, total: number) =>
  t(total === 1 ? 'path.sectionOne' : 'path.sectionMany', {finished, total});

export const diamondsText = (count: number) =>
  t(count === 1 ? 'path.diamondsOne' : 'path.diamondsMany', {count});

const KINDS: Record<ActivityType, string> = {
  [ActivityType.multiple_choice]: t('path.kind.multiple_choice'),
  [ActivityType.code_completion_exercise]: t(
    'path.kind.code_completion_exercise',
  ),
  [ActivityType.code_organization]: t('path.kind.code_organization'),
  [ActivityType.explanation]: t('path.kind.explanation'),
};

/** The kind of a lesson in words, or null for one the app doesn't know. */
export const kindText = (type: ActivityType): string | null =>
  KINDS[type] ?? null;

const LEVELS: Record<CourseLevel, string> = {
  [CourseLevel.beginner]: t('path.level.beginner'),
  [CourseLevel.intermediate]: t('path.level.intermediate'),
  [CourseLevel.advanced]: t('path.level.advanced'),
};

/** "Nível iniciante", or nothing for a level the app doesn't know. */
export const levelText = (level?: CourseLevel | null): string | undefined =>
  level ? LEVELS[level] : undefined;

/** Why a locked lesson is locked: "abre depois da lição 8". */
const opensAfter = (lesson: PathLesson) =>
  lesson.number > 1 ? t('path.opensAfter', {number: lesson.number - 1}) : null;

/**
 * The line under a lesson's number: its state in words, then its kind or,
 * for a locked one, what opens it. The current lesson has its own card.
 */
export function lessonCaption(lesson: PathLesson): string {
  const {status} = lesson;
  const parts =
    status === 'locked'
      ? [t('path.state.locked'), opensAfter(lesson)]
      : [
          status === 'done' ? t('path.state.done') : t('path.state.open'),
          kindText(lesson.activity.type),
        ];
  return parts.filter(Boolean).join(' · ');
}

/** What a screen reader says for a lesson: number, state and kind. */
export function lessonSpokenName(lesson: PathLesson): string {
  const {status} = lesson;
  return [
    t('path.lesson', {number: lesson.number}),
    status === 'current'
      ? t('path.current')
      : status === 'done'
      ? t('path.state.done')
      : status === 'open'
      ? t('path.state.open')
      : t('path.state.locked'),
    status === 'locked' && opensAfter(lesson),
    kindText(lesson.activity.type),
  ]
    .filter(Boolean)
    .join(', ');
}

/**
 * The screen that opens a lesson of each kind. A kind this version of
 * the app doesn't know opens a notice that says so.
 */
export const lessonRoute = (type: ActivityType) =>
  type === ActivityType.code_completion_exercise
    ? ('CodeCompletionExercise' as const)
    : type === ActivityType.multiple_choice
    ? ('MultipleChoiceExercise' as const)
    : type === ActivityType.code_organization
    ? ('CodeOrderingExercise' as const)
    : type === ActivityType.explanation
    ? ('Explanation' as const)
    : ('LessonUnavailable' as const);
