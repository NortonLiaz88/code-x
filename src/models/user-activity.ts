/** What an answer earned, as `POST /user-activities` sends it. */
export interface NewProgress {
  accumulatedDiamonds: number;
  accumulatedExpirience: number;
  accumulatedTime: number;
  consecutiveDays: number;
}
