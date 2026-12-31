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
  /**
   * Code ordering: the lines in the order the student first sees them.
   * Indentation is part of a line.
   */
  code_lines?: string[];
  /** Code ordering: what the finished program prints. */
  expected_output?: string;
  template_name?: ActivityType;
  /**
   * "What does this code show?": every option is what the program could
   * print. The rest is a multiple choice lesson, graded the same way.
   */
  options_are_output?: boolean;
  topic?: string;
  level?: string;
  /** Not sent today; shown after a wrong answer when the API adds one. */
  hint?: string;
  tip?: string;
}

/**
 * What `POST /user-activities` answers. It never carries the right
 * answer: that comes only from `POST /user-activities/answer`, when the
 * student asks for it (see utils/wrong-answer.ts).
 */
export interface AnswerResult {
  id: number;
  activityId: number;
  userCourseId: number;
  correct: boolean;
  finished: boolean;
  progress: NewProgress;
  /** Wrong answers since the student last got it right or saw the answer. */
  wrongAnswers?: number;
  /** True when the student may ask for the right answer. */
  canSeeAnswer?: boolean;
  /** After a wrong answer, why that choice is wrong, when the lesson says. */
  explanation?: string;
}
