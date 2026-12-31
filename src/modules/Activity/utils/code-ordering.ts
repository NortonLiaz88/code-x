import {t} from '../../../i18n';
import {spokenLine} from './spoken-code';

/** One line of a code ordering lesson. */
export interface CodeLine {
  /** Its place in the order the lesson came in: stable while it moves. */
  id: number;
  /** The code without its indentation. */
  text: string;
  /** How many characters of indentation it has. */
  indent: number;
  /** How deep it is, in steps of the lesson's smallest indentation. */
  level: number;
  /** The line as the API sent it, which is what goes back. */
  raw: string;
}

// A tab counts as four spaces, only to compare indentations.
const indentOf = (line: string) =>
  line.match(/^[ \t]*/)![0].replace(/\t/g, '    ').length;

// The API compares lines without the spaces at their end and without \r.
const comparable = (line: string) => line.replace(/\s+$/, '');

/** True for the lines of a lesson this screen can show. */
export const areCodeLines = (lines: unknown): lines is string[] =>
  Array.isArray(lines) &&
  lines.length >= 2 &&
  lines.every(line => typeof line === 'string' && !!line.trim());

/** The lesson's lines, in the order the student first sees them. */
export function buildCodeLines(lines: string[]): CodeLine[] {
  const indents = lines.map(indentOf);
  const step = Math.min(...indents.filter(indent => indent > 0), Infinity);
  return lines.map((raw, id) => ({
    id,
    text: raw.trim(),
    indent: indents[id]!,
    level: Number.isFinite(step) ? Math.round(indents[id]! / step) : 0,
    raw,
  }));
}

/** The order after the line at `from` trades places with a neighbour. */
export function moveLine(order: number[], from: number, step: -1 | 1) {
  const to = from + step;
  if (from < 0 || from >= order.length || to < 0 || to >= order.length) {
    return order;
  }
  const next = [...order];
  [next[from], next[to]] = [next[to]!, next[from]!];
  return next;
}

/**
 * What is sent to be graded: the lines in the student's order, each as
 * the API sent it, so the indentation goes back untouched.
 */
export const orderResponse = (lines: CodeLine[], order: number[]) =>
  order.map(id => lines[id]!.raw).join('\n');

/**
 * The order that builds a shown answer, or null when the lesson's lines
 * can't build it. Lines are matched by their text, so two equal lines
 * may take either place.
 */
export function orderForAnswer(
  lines: CodeLine[],
  answer: string,
): number[] | null {
  const wanted = answer.replace(/\s+$/, '').split('\n').map(comparable);
  if (wanted.length !== lines.length) {
    return null;
  }
  const free = new Set(lines.map(line => line.id));
  const order: number[] = [];
  for (const text of wanted) {
    const line = lines.find(
      each => free.has(each.id) && comparable(each.raw) === text,
    );
    if (!line) {
      return null;
    }
    free.delete(line.id);
    order.push(line.id);
  }
  return order;
}

/** A line as a screen reader says it: "print numero, com recuo". */
export const spokenCodeLine = (line: CodeLine) => {
  const said = spokenLine(line.text);
  return line.level === 0
    ? said
    : line.level === 1
    ? t('lesson.ordering.indented', {line: said})
    : t('lesson.ordering.indentedMany', {line: said, levels: line.level});
};

/** The lines of an order, one after the other, for a screen reader. */
export const spokenOrder = (lines: CodeLine[], order: number[]) =>
  order
    .map((id, index) =>
      t('lesson.ordering.spokenLine', {
        position: index + 1,
        line: spokenCodeLine(lines[id]!),
      }),
    )
    .join('. ');
