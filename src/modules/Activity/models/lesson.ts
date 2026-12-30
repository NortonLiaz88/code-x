import {ActivityType} from '../../../enums';
import {NewProgress} from '../../../models/user-activity';

/** The options of a lesson, by letter: {a: '5', b: '6', ...}. */
export type Alternatives = Record<string, string>;

/**
 * A lesson as `GET /activities/:course/:id` sends it: the API removes the
 * answer. Code ordering lessons have `code_lines` and no alternatives.
 */
export interface Lesson {
  _id: string;
  question: string;
  /** Markdown: usually one fenced block, with ---- or ____ for the gap. */
  code?: string;
  alternatives?: Alternatives;
  template_name?: ActivityType;
  topic?: string;
  level?: string;
  /** Not sent today; shown after a wrong answer when the API adds one. */
  hint?: string;
  tip?: string;
}

/**
 * What `POST /user-activities` answers, without `correctAnswer`: the
 * lesson service drops it, so no screen can show it by accident.
 */
export interface AnswerResult {
  id: number;
  activityId: number;
  userCourseId: number;
  correct: boolean;
  finished: boolean;
  progress: NewProgress;
}
