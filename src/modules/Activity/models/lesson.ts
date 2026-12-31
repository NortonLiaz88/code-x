import {ActivityType} from '../../../enums';
import {LessonStatus} from '../../../models/course';
import {NewProgress} from '../../../models/user-activity';

/** The options of a lesson, by letter: {a: '5', b: '6', ...}. */
export type Alternatives = Record<string, string>;

/** A variable and its value after a step's code ran, as Python shows it. */
export interface StepVariable {
  name: string;
  value: string;
}

/** One screen of an explanation. */
export interface ExplanationStep {
  title: string;
  /** One or two sentences; `backticks` go around code. */
  text: string;
  /** Markdown with one fenced block, like a lesson's code. */
  code?: string;
  /** What the code prints, when it prints something. */
  output?: string;
  /**
   * The program stops with an error: the last line of Python's message.
   * `output` is then what was printed before it.
   */
  error?: string;
  variables?: StepVariable[];
}

/**
 * A lesson as `GET /activities/:course/:id` sends it: the API removes the
 * answer. Code ordering lessons have `code_lines` and no alternatives;
 * an explanation has `steps` and nothing to answer.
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
  /** Explanation: its screens, in order. `question` is its title. */
  steps?: ExplanationStep[];
  template_name?: ActivityType;
  /**
   * "What does this code show?": every option is what the program could
   * print. The rest is a multiple choice lesson, graded the same way.
   */
  options_are_output?: boolean;
  topic?: string;
  level?: string;
  /** `draft` until a teacher reviewed the lesson. */
  status?: LessonStatus;
  /**
   * Which lesson this is and which version of it, for a problem report.
   * Missing for a lesson without a record, and from an older API.
   */
  recordId?: string;
  recordVersion?: number;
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
