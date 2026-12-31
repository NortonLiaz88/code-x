import {CourseLevel, Language} from '../../../enums';
import {t} from '../../../i18n';
import {CourseSummary} from '../../../models/course';
import {languageName} from '../../../utils/programming';
import {LANGUAGES} from '../../SignUp/steps';

export interface CourseOption<Value extends string> {
  value: Value;
  label: string;
  hint: string;
}

/** The levels, from the easiest. */
export const LEVELS: CourseLevel[] = [
  CourseLevel.beginner,
  CourseLevel.intermediate,
  CourseLevel.advanced,
];

const hasLessons = (courses: CourseSummary[], language: string) =>
  courses.some(course => course.language === language && course.lessons > 0);

/**
 * The languages to choose from: the four of sign-up, in that order, and
 * the student's own when it is another one, so their course is always
 * on the list. Each says whether it has lessons at any level.
 */
export function languageOptions(
  courses: CourseSummary[],
  own?: Language | null,
): CourseOption<Language>[] {
  const languages = LANGUAGES.map(option => option.value as Language);
  if (own && !languages.includes(own)) {
    languages.push(own);
  }
  return languages.map(value => ({
    value,
    label: languageName(value),
    hint: hasLessons(courses, value)
      ? t('courses.ready')
      : t('courses.notReady'),
  }));
}

/**
 * The three levels with what each teaches. When the chosen language has
 * lessons but not at a level, that level says so instead: choosing it
 * would open an empty path.
 */
export function levelOptions(
  courses: CourseSummary[],
  language: Language | null,
): CourseOption<CourseLevel>[] {
  const ready = !!language && hasLessons(courses, language);
  return LEVELS.map(value => {
    const lessons = courses.some(
      course =>
        course.language === language &&
        course.level === value &&
        course.lessons > 0,
    );
    return {
      value,
      label: t(`courses.levels.${value}.name`),
      hint:
        ready && !lessons
          ? t('courses.levelNotReady')
          : t(`courses.levels.${value}.topics`),
    };
  });
}
