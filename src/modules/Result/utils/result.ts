import {t} from '../../../i18n';
import {Course} from '../../../models/course';
import {NewProgress} from '../../../models/user-activity';
import {countOf, daysText, monthName, xpText} from '../../../utils/amounts';
import {diamondsText} from '../../Home/utils/path';

/** Why a right answer earned nothing. `unknown`: the app can't tell. */
export type NothingEarned = 'doneBefore' | 'answerShown' | 'unknown';

/** What the app knew of a lesson before its right answer was counted. */
export interface LessonBefore {
  /** Its place in the course, or null when the course isn't in memory. */
  number: number | null;
  /** Why it earns nothing now, if it doesn't. */
  nothingEarned: NothingEarned;
}

/**
 * Looks the lesson up in the course as it was before this answer: its
 * number, and whether it had been finished or had its answer shown.
 */
export function lessonBefore(
  course: Course | null,
  activityId: number,
): LessonBefore {
  const activities = course?.activities ?? [];
  const index = activities.findIndex(activity => activity.id === activityId);
  const activity = activities[index];
  return {
    number: activity ? index + 1 : null,
    // A lesson whose answer was shown is finished too, so that goes first.
    nothingEarned: activity?.revealed
      ? 'answerShown'
      : activity?.finished
      ? 'doneBefore'
      : 'unknown',
  };
}

export interface Earned {
  diamonds: number;
  xp: number;
}

/** What this answer earned, or null when it earned nothing. */
export function earnedOf(progress?: NewProgress | null): Earned | null {
  const diamonds = countOf(progress?.accumulatedDiamonds) ?? 0;
  const xp = countOf(progress?.accumulatedExpirience) ?? 0;
  return diamonds > 0 || xp > 0 ? {diamonds, xp} : null;
}

export interface StudyDays {
  thisMonth: number;
  total: number;
}

/** The study days after this answer, or null when the API sends none. */
export function studyDaysOf(progress?: NewProgress | null): StudyDays | null {
  const thisMonth = countOf(progress?.studyDaysThisMonth);
  const total = countOf(progress?.studyDaysTotal);
  return thisMonth === null || total === null ? null : {thisMonth, total};
}

/** "Lição 8 concluída", or "Lição concluída" without a number. */
export const resultTitle = (number: number | null) =>
  number === null ? t('result.titleNoNumber') : t('result.title', {number});

const NOTHING_EARNED: Record<NothingEarned, string> = {
  doneBefore: t('result.doneBefore'),
  answerShown: t('result.answerShown'),
  unknown: t('result.nothingEarned'),
};

/** The one line that takes the place of "Você ganhou". */
export const nothingEarnedText = (reason: NothingEarned) =>
  NOTHING_EARNED[reason];

/** "6 dias em dezembro" and "9 dias no total". */
export const studyDaysTexts = (days: StudyDays, today: Date = new Date()) => ({
  inMonth: t('result.inMonth', {
    days: daysText(days.thisMonth),
    month: monthName(today),
  }),
  inTotal: t('result.inTotal', {days: daysText(days.total)}),
});

/**
 * What a screen reader says when the result opens, in one go: the answer
 * is right, and what it earned or why it earned nothing. That the lesson
 * is finished is the screen's title, which gets the focus.
 */
export const resultSpoken = (before: LessonBefore, earned: Earned | null) =>
  [
    t('result.right'),
    earned
      ? t('result.spokenEarned', {
          diamonds: diamondsText(earned.diamonds),
          xp: xpText(earned.xp),
        })
      : nothingEarnedText(before.nothingEarned),
  ].join(' ');
