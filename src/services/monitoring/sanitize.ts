import {isAxiosError} from 'axios';

const MAX_INPUT = 2000;
const MAX_LENGTH = 200;

// In this order: an address may hold an email.
const PERSONAL: [RegExp, string][] = [
  [/\b[a-z][a-z0-9+.-]*:\/\/[^\s"'<>)]+/gi, '[url]'],
  [/[^\s"'<>()@]+@[^\s"'<>()@]+\.[a-z]{2,}/gi, '[email]'],
  // Phone numbers, CPF, IP addresses, ids.
  [/\(?\d[\d\s().-]{4,}\d/g, '[number]'],
  // Quoted text, unless it is one name from the code ('map', "user_id").
  [/(["'`])(?![A-Za-z_$][\w$]{0,39}\1)[^"'`\n]+\1/g, '[text]'],
];

/**
 * Takes addresses, emails, long numbers and quoted text out of a
 * message. Cut short first: a very long message would take seconds.
 */
export const scrub = (text: string): string =>
  PERSONAL.reduce(
    (clean, [pattern, label]) => clean.replace(pattern, label),
    text.slice(0, MAX_INPUT),
  ).slice(0, MAX_LENGTH);

// Errors the JavaScript engine raises itself: their messages are about
// the code ("undefined is not a function"). Any other error may have
// been given a name, a question or an answer as its message.
const ENGINE_ERRORS = ['TypeError', 'ReferenceError', 'RangeError'];

/**
 * What may be sent as the message of an error. An engine error keeps
 * its message, scrubbed. Every other error sends none: its name and its
 * place in the code say what it was.
 */
export const safeMessage = (
  name: string | null | undefined,
  message: unknown,
): string =>
  name && ENGINE_ERRORS.includes(name) ? scrub(String(message ?? '')) : '';

/** The name of an error, when it looks like a name from the code. */
export const safeName = (name: unknown): string =>
  typeof name === 'string' && /^[A-Za-z]\w{0,59}$/.test(name) ? name : 'Error';

const AT = /^\s+at\s/;

/**
 * The lines of code of a stack, without the message it starts with. The
 * message can have lines that look like lines of code, so it is found
 * and cut off, not guessed. When it can't be found (it was changed
 * after the error was made), no line is kept.
 */
const frames = (error: Error): string[] => {
  const stack = String(error.stack ?? '');
  const message = String(error.message ?? '');
  const found = stack.indexOf(message);
  if (message && found < 0) {
    return [];
  }
  const rest = message
    ? stack.slice(found + message.length)
    : stack.slice(stack.indexOf('\n') + 1 || stack.length);
  return rest.split('\n').filter(line => AT.test(line));
};

/**
 * A copy of an error that is safe to send: its name and its place in
 * the code. A failed request adds its status, an engine error its
 * scrubbed message, and nothing else has a message. Something thrown
 * that is not an error keeps only its type.
 */
export const safeError = (error: unknown): Error => {
  let name = 'Error';
  let message = '';
  let lines: string[] = [];
  if (isAxiosError(error)) {
    name = 'AxiosError';
    message = `HTTP ${Number(error.response?.status) || 'no answer'}`;
    lines = frames(error);
  } else if (error instanceof Error) {
    name = safeName(error.name);
    message = safeMessage(error.name, error.message);
    lines = frames(error);
  } else {
    message = `Thrown ${typeof error}`;
  }
  const clean = new Error(message);
  clean.name = name;
  clean.stack = [message ? `${name}: ${message}` : name, ...lines].join('\n');
  return clean;
};
