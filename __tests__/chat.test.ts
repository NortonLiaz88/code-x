import {describe, expect, it} from '@jest/globals';
import {
  ChatConversation,
  conversationTitle,
  dayLabel,
  groupByDay,
  NO_TOPIC,
} from '../src/modules/Chat/models/chat';

// Local times, so the day boundaries do not depend on the machine's zone.
const at = (y: number, m: number, d: number, h = 10) =>
  new Date(y, m - 1, d, h).toISOString();

const conversation = (
  referenceId: string,
  lastMessageAt: string,
  extra: Partial<ChatConversation> = {},
): ChatConversation => ({
  referenceId,
  topic: '',
  createdAt: lastMessageAt,
  lastMessageAt,
  ...extra,
});

const now = new Date(2026, 11, 8, 15);

describe('dayLabel', () => {
  it('says Hoje and Ontem for the last two days', () => {
    expect(dayLabel(new Date(2026, 11, 8, 0, 5), now)).toBe('Hoje');
    expect(dayLabel(new Date(2026, 11, 7, 23, 59), now)).toBe('Ontem');
  });

  it('writes older days in words, with the year only when it differs', () => {
    expect(dayLabel(new Date(2026, 9, 19), now)).toBe('19 de outubro');
    expect(dayLabel(new Date(2025, 2, 1), now)).toBe('1 de março de 2025');
  });

  it('knows yesterday across a month boundary', () => {
    expect(dayLabel(new Date(2026, 10, 30), new Date(2026, 11, 1))).toBe(
      'Ontem',
    );
  });
});

describe('groupByDay', () => {
  it('groups by day, newest day and conversation first', () => {
    const sections = groupByDay(
      [
        conversation('a', at(2026, 10, 19, 9)),
        conversation('b', at(2026, 12, 8, 14)),
        conversation('c', at(2026, 10, 19, 16)),
      ],
      now,
    );

    expect(
      sections.map(s => [s.title, s.data.map(c => c.referenceId)]),
    ).toEqual([
      ['Hoje', ['b']],
      ['19 de outubro', ['c', 'a']],
    ]);
  });

  it('returns no sections when there are no conversations', () => {
    expect(groupByDay([], now)).toEqual([]);
  });
});

describe('conversationTitle', () => {
  it("uses the student's first question", () => {
    expect(
      conversationTitle(
        conversation('a', at(2026, 12, 8), {
          preview: 'O que é uma pilha?',
          topic: 'Pilhas',
        }),
      ),
    ).toBe('O que é uma pilha?');
  });

  it('falls back to the topic, then to a fixed label', () => {
    expect(
      conversationTitle(conversation('a', at(2026, 12, 8), {topic: 'Laços'})),
    ).toBe('Laços');
    expect(
      conversationTitle(conversation('a', at(2026, 12, 8), {preview: '  '})),
    ).toBe(NO_TOPIC);
  });
});
