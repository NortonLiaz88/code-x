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

// Enough for any real lesson; stops a search that would never end.
const MAX_STEPS = 20000;

/**
 * The bank words that build `answer`, in order, or null when the bank
 * can't build it (some old lessons have an answer that is none of their
 * alternatives). Each copy of a word is used once, so an answer that
 * needs "hora" twice takes both copies.
 *
 * The answer's own words are tried first. The API ignores spaces when it
 * grades, so an answer written without them ("x=10") is also built from
 * words that spell it out ("x", "=", "10").
 */
export function wordsForAnswer(
  words: BankWord[],
  answer: string,
): number[] | null {
  const free = new Map<string, number[]>();
  words.forEach(word => {
    free.set(word.text, [...(free.get(word.text) ?? []), word.id]);
  });

  const spaced = wordsOf(answer);
  if (!spaced.length) {
    return null;
  }
  const taken = new Map<string, number>();
  const direct = spaced.map(text => {
    const at = taken.get(text) ?? 0;
    taken.set(text, at + 1);
    return free.get(text)?.[at];
  });
  if (direct.every(id => id !== undefined)) {
    return direct as number[];
  }

  // Longer words first, so "<=" is tried before "<".
  const texts = Array.from(free.keys()).sort((a, b) => b.length - a.length);
  const target = spaced.join('');
  const used = new Map<string, number>();
  const path: number[] = [];
  let steps = 0;
  const build = (from: number): boolean => {
    if (from === target.length) {
      return true;
    }
    for (const text of texts) {
      const at = used.get(text) ?? 0;
      const ids = free.get(text)!;
      if (at >= ids.length || !target.startsWith(text, from)) {
        continue;
      }
      if (++steps > MAX_STEPS) {
        return false;
      }
      used.set(text, at + 1);
      path.push(ids[at]!);
      if (build(from + text.length)) {
        return true;
      }
      path.pop();
      used.set(text, at);
    }
    return false;
  };
  return build(0) ? path : null;
}
