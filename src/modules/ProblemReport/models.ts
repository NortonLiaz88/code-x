/** What happened, as the API names it. The order is the screen's. */
export const PROBLEM_KINDS = [
  'app_broken',
  'lesson_error',
  'unclear',
  'other',
] as const;
export type ProblemKind = (typeof PROBLEM_KINDS)[number];

/** The screen a report is opened from, as the API names it. */
export type ProblemScreen =
  | 'account'
  | 'lesson'
  | 'lesson_not_loaded'
  | 'path_not_loaded'
  | 'courses_not_loaded';

/** The longest text the API takes. */
export const MAX_PROBLEM_TEXT = 1000;

/** The lesson the student was in when they opened the report. */
export interface ReportedLesson {
  /** Its id in the lesson store: what the API finds it by. */
  referenceId: string;
  /** Its title in the path, shown when the record id isn't known. */
  name: string;
  /** Known once the lesson loaded, when it has a record. */
  recordId?: string;
  version?: number;
}

/** Where a report comes from: the params of the ProblemReport screen. */
export interface ProblemContext {
  screen: ProblemScreen;
  lesson?: ReportedLesson;
}

/** What the student fills in. */
export interface ProblemForm {
  kind: ProblemKind | null;
  text: string;
}
