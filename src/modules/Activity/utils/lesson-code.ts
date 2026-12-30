/** Three or more dashes or underscores mark where the code is to be completed. */
const GAP = /-{3,}|_{3,}/;

export interface LessonCode {
  /** The code without its markdown fence. */
  code: string;
  /** The tag after the opening fence, such as "python". */
  language?: string;
}

/**
 * Lessons send their code as markdown, usually one fenced block. This
 * takes the code out of the first fence, or the whole text when there is
 * none ("x = ----").
 */
export function parseLessonCode(markdown?: string): LessonCode | null {
  const text = markdown?.trim();
  if (!text) {
    return null;
  }
  const fence = text.match(/```([^\n`]*)\n([\s\S]*?)(?:\n?```|$)/);
  if (!fence) {
    return {code: text};
  }
  const code = fence[2]!.replace(/\s+$/, '');
  if (!code) {
    return null;
  }
  return {code, language: fence[1]!.trim() || undefined};
}

/**
 * The code cut at its gaps: ["soma = ", "\nprint(soma)"] has one gap
 * between the two pieces.
 */
export const splitAtGaps = (code: string) => code.split(new RegExp(GAP, 'g'));

/** Options written on several lines are code, and keep their line breaks. */
export const looksLikeCode = (text: string) => text.includes('\n');

/** A lesson's answer as plain code: some are stored inside a fence. */
export const answerAsCode = (answer: string) =>
  parseLessonCode(answer)?.code ?? answer.trim();
