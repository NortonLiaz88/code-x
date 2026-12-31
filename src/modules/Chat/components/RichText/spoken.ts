import {t} from '../../../../i18n';

// `x`, or ``x`` when there is a backtick inside, as in Markdown.
const CODE_SPAN = /(`+)([\s\S]*?[^`])\1(?!`)/g;
// Stands for a code span while the marks around it go away: a character
// Unicode gives to nobody.
const HOLD = '\uE000';
const HELD = /\uE000(\d+)\uE000/g;

/**
 * A tutor answer as a screen reader says it when it arrives: without the
 * Markdown marks, and with "Bloco de código" where a code sample is. The
 * student finds the code itself in the answer, and can go through it at
 * their own pace.
 *
 * What is inside `backticks` is code and stays as it is: the ** of
 * `2 ** 3` and the __ of `__init__` are not marks.
 */
export const spokenMarkdown = (text: string): string => {
  const spans: string[] = [];
  return text
    .replace(/```[\s\S]*?(```|$)/g, ` ${t('chat.codeBlock')}. `)
    .replace(CODE_SPAN, (_, _ticks, code: string) => {
      spans.push(code);
      return `${HOLD}${spans.length - 1}${HOLD}`;
    })
    .replace(/\*\*(?=\S)([\s\S]*?\S)\*\*/g, '$1')
    .replace(/(^|\W)__(?=\S)([\s\S]*?\S)__(?=\W|$)/g, '$1$2')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(HELD, (_, index: string) => spans[Number(index)]!);
};
