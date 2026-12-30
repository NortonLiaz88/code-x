import {Alternatives} from '../models/lesson';

/** One word of the bank. Two equal words are two entries with their own id. */
export interface BankWord {
  id: number;
  text: string;
}

const wordsOf = (snippet: string) => snippet.split(/\s+/).filter(Boolean);

// A small seeded generator (mulberry32), so a lesson's words come in the
// same order every time it opens. Integer hashing needs bit operations.
/* eslint-disable no-bitwise */
function seededRandom(seed: string) {
  let state = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    state = Math.imul(state ^ seed.charCodeAt(i), 16777619);
  }
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/* eslint-enable no-bitwise */

/**
 * The words the student builds the answer from: every word of every
 * alternative, split at spaces. A word is repeated as many times as the
 * alternative that uses it most needs, so each alternative can be built
 * ("hora >= 6 and hora < 12" needs "hora" twice) and the number of copies
 * doesn't give the answer away. The order is mixed, the same way each
 * time for the same `seed`.
 */
export function buildWordBank(
  alternatives: Alternatives,
  seed: string,
): BankWord[] {
  const copies = new Map<string, number>();
  const texts: string[] = [];
  Object.keys(alternatives)
    .sort()
    .forEach(key => {
      const used = new Map<string, number>();
      wordsOf(alternatives[key] ?? '').forEach(word => {
        const count = (used.get(word) ?? 0) + 1;
        used.set(word, count);
        if (count > (copies.get(word) ?? 0)) {
          copies.set(word, count);
          texts.push(word);
        }
      });
    });

  const random = seededRandom(seed);
  for (let i = texts.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [texts[i], texts[j]] = [texts[j]!, texts[i]!];
  }
  return texts.map((text, id) => ({id, text}));
}

/**
 * The answer as the API grades it: the placed words in order. The API
 * ignores spaces in code completion, so one space between words is safe.
 */
export const joinWords = (words: BankWord[]) =>
  words.map(word => word.text).join(' ');
