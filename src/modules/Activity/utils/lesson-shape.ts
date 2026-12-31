import {ActivityType} from '../../../enums';
import {ExplanationStep, Lesson, StepVariable} from '../models/lesson';
import {areCodeLines} from './code-ordering';
import {parseLessonCode} from './lesson-code';

const isText = (value: unknown): value is string =>
  typeof value === 'string' && !!value.trim();

const areSteps = (steps: unknown): steps is ExplanationStep[] =>
  Array.isArray(steps) &&
  steps.length > 0 &&
  steps.every(step => isText(step?.title) && isText(step?.text));

/**
 * Whether a screen can show this lesson: it has the type the screen
 * expects, and steps to read, lines to put in order or options to choose
 * from. A lesson that doesn't fit opens the "unavailable" notice.
 */
export const lessonFits = (lesson: Lesson, type: ActivityType) =>
  (!lesson.template_name || lesson.template_name === type) &&
  (type === ActivityType.explanation
    ? areSteps(lesson.steps)
    : type === ActivityType.code_organization
    ? areCodeLines(lesson.code_lines)
    : !!lesson.alternatives && Object.values(lesson.alternatives).some(isText));

/** A step of an explanation, ready to draw. */
export interface ShownStep {
  title: string;
  text: string;
  code: string | null;
  output: string | null;
  /** The message the program stops with, when it stops with an error. */
  error: string | null;
  variables: StepVariable[];
}

/**
 * The steps of an explanation with what can be drawn of each: the output
 * and the variables belong to the code, so they go when there is none.
 */
export const shownSteps = (lesson: Lesson | null): ShownStep[] =>
  (areSteps(lesson?.steps) ? lesson.steps : []).map(step => {
    const code = parseLessonCode(step.code)?.code ?? null;
    const variables = Array.isArray(step.variables) ? step.variables : [];
    return {
      title: step.title.trim(),
      text: step.text.trim(),
      code,
      output: code && isText(step.output) ? step.output : null,
      error: code && isText(step.error) ? step.error.trim() : null,
      variables: code
        ? variables
            .filter(
              variable =>
                isText(variable?.name) && variable.value !== undefined,
            )
            .map(({name, value}) => ({name, value: String(value)}))
        : [],
    };
  });
