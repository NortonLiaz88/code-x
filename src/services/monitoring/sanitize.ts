import {isAxiosError} from 'axios';

const MAX_LENGTH = 200;

// In this order: an address may hold an email, a token may hold digits.
const PERSONAL: [RegExp, string][] = [
  [/\b[a-z][a-z0-9+.-]*:\/\/[^\s"'<>)]+/gi, '[url]'],
  [/[^\s"'<>()@]+@[^\s"'<>()@]+\.[a-z]{2,}/gi, '[email]'],
  [/\bBearer\s+\S+/gi, '[token]'],
  [/\beyJ[\w-]+\.[\w-]+(\.[\w-]+)?/g, '[token]'],
  [/\b[\w-]{24,}\b/g, '[token]'],
  // Phone numbers, CPF, IP addresses, ids.
  [/\(?\d[\d\s().-]{4,}\d/g, '[number]'],
  // Quoted text, unless it is one name from the code ('map', "user_id").
  [/(["'`])(?![A-Za-z_$][\w$]{0,39}\1)[^"'`\n]+\1/g, '[text]'],
];

/**
 * Takes what could name a person out of a message: addresses, emails,
 * tokens, long numbers and quoted text. What is left says what kind of
 * failure it was.
 */
export const scrub = (text: string): string =>
  PERSONAL.reduce(
    (clean, [pattern, label]) => clean.replace(pattern, label),
    text,
  ).slice(0, MAX_LENGTH);

/**
 * A copy of an error that is safe to send: the same name and the same
 * place in the code, with a scrubbed message. A failed request keeps
 * only its status, because its message and its data can hold what the
 * student typed. Something thrown that is not an error keeps only its
 * type.
 */
export const safeError = (error: unknown): Error => {
  let message: string;
  let name = 'Error';
  let stack: string | undefined;
  if (isAxiosError(error)) {
    name = 'AxiosError';
    message = `HTTP ${error.response?.status ?? scrub(String(error.code))}`;
    stack = error.stack;
  } else if (error instanceof Error) {
    name = scrub(String(error.name));
    message = scrub(String(error.message));
    stack = error.stack;
  } else {
    message = `Thrown ${typeof error}`;
  }
  const clean = new Error(message);
  clean.name = name;
  if (stack) {
    // The stack starts with the message: keep only the lines of code.
    const frames = stack.split('\n').filter(line => /^\s+at\s/.test(line));
    clean.stack = [`${name}: ${message}`, ...frames].join('\n');
  }
  return clean;
};
