import {t} from '../../../i18n';
import ptBR from '../../../i18n/pt-BR';

type SymbolName = keyof typeof ptBR.lesson.symbols;

// Words made only of symbols, which screen readers skip or read badly.
const SYMBOLS: Record<string, SymbolName> = {
  '=': 'assign',
  '==': 'equal',
  '!=': 'notEqual',
  '<': 'less',
  '>': 'greater',
  '<=': 'lessOrEqual',
  '>=': 'greaterOrEqual',
  '+': 'plus',
  '-': 'minus',
  '*': 'asterisk',
  '**': 'doubleAsterisk',
  '/': 'slash',
  '%': 'percent',
  ':': 'colon',
  ';': 'semicolon',
  ',': 'comma',
};

/** A word as a screen reader says it. */
export const spokenWord = (text: string) => {
  const symbol = SYMBOLS[text];
  return symbol ? t(`lesson.symbols.${symbol}`) : text;
};

// Brackets are often skipped, and "[3]" and "3" are different screens.
const withBrackets = (line: string) =>
  line
    .replace(/\[/g, ` ${t('lesson.symbols.openBracket')} `)
    .replace(/\]/g, ` ${t('lesson.symbols.closeBracket')} `);

/** What a program prints, as a screen reader says it, line by line. */
export const spokenOutput = (output: string) =>
  output
    .split('\n')
    .map(
      line =>
        withBrackets(line)
          .split(/\s+/)
          .filter(Boolean)
          .map(spokenWord)
          .join(' ') || t('lesson.output.emptyLine'),
    )
    .join(t('lesson.output.nextLine'));
