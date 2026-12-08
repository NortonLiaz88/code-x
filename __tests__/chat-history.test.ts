import {describe, expect, it, jest} from '@jest/globals';

jest.mock('react-native-uuid', () => ({
  v4: (() => {
    let n = 0;
    return () => `id-${++n}`;
  })(),
}));
jest.mock('../src/modules/Auth/hooks/use-auth', () => ({
  useAuthProvider: () => ({token: null}),
}));

import {
  lastQuickReplies,
  STUDENT_ID,
  questionBefore,
  toChatMessages,
  TUTOR_ID,
} from '../src/modules/Chat/hooks/useMessage';

describe('reopening a conversation', () => {
  const history = [
    {role: 'user' as const, content: 'O que é uma pilha?', quickReplies: []},
    {
      role: 'assistant' as const,
      content: 'Uma pilha guarda itens em ordem LIFO.',
      quickReplies: ['Ver exemplo', 'push e pop'],
    },
  ];

  it('shows student and tutor messages in order', () => {
    const messages = toChatMessages(history);

    expect(messages.map(m => [m.author.id, m.text])).toEqual([
      [STUDENT_ID, 'O que é uma pilha?'],
      [TUTOR_ID, 'Uma pilha guarda itens em ordem LIFO.'],
    ]);
  });

  it("lets the student report the tutor's answers, not their own", () => {
    const messages = toChatMessages(history);

    expect(messages.map(m => !!m.generated)).toEqual([false, true]);
  });

  it('finds the question before an answer, for a report', () => {
    const messages = toChatMessages([...history, ...history]);

    expect(questionBefore(messages, messages[3])).toBe('O que é uma pilha?');
    expect(questionBefore(messages.slice(1), messages[1])).toBeUndefined();
  });

  it("offers the tutor's last quick replies", () => {
    expect(lastQuickReplies(history)).toEqual(['Ver exemplo', 'push e pop']);
  });

  it('offers none when the student spoke last', () => {
    expect(lastQuickReplies(history.slice(0, 1))).toEqual([]);
    expect(lastQuickReplies([])).toEqual([]);
  });
});
