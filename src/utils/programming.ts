import {t} from '../i18n';
import ptBR from '../i18n/pt-BR';

/** The lesson topics the API knows, by the English name it sends. */
export const concepts: string[] = Object.keys(ptBR.topics);

// Topic names are data, so the key is only known when the lesson arrives.
const translate = t as unknown as (
  key: string,
  options: {defaultValue: string},
) => string;

/** A topic's name in the app's language, or as sent when it is a new one. */
export function translateConcepts(item: string): string {
  return translate(`topics.${item}`, {defaultValue: item});
}

// The API names two languages without their symbols.
const LANGUAGE_NAMES: Record<string, string> = {
  CPlusPlus: 'C++',
  CSharp: 'C#',
};

/** A language's name as people write it: "C++" for the API's "CPlusPlus". */
export function languageName(language?: string | null): string {
  return language ? LANGUAGE_NAMES[language] ?? language : '';
}
