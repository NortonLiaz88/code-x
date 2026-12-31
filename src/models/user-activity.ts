/**
 * What one answer earned, as `POST /user-activities` sends it. Diamonds
 * and XP are this answer's, not the student's totals: 10 and 20 for the
 * first right answer to a lesson, and 0 for a lesson done again or whose
 * answer was shown before. The totals are in `Progress` (models/profile).
 */
export interface NewProgress {
  accumulatedDiamonds: number;
  accumulatedExpirience: number;
  /** Not measured: the API always sends null. */
  accumulatedTime: null;
  /** Days with a lesson this month and since sign-up. An older API sends neither. */
  studyDaysThisMonth?: number;
  studyDaysTotal?: number;
  consecutiveDays: number;
}
