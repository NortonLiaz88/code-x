import {describe, expect, it} from '@jest/globals';
import {
  groupByTopic,
  NO_TOPIC,
  ChatConversation,
} from '../src/modules/Chat/models/chat';

const conversation = (
  referenceId: string,
  topic: string,
  lastMessageAt: string,
): ChatConversation => ({
  referenceId,
  topic,
  createdAt: lastMessageAt,
  lastMessageAt,
});

describe('groupByTopic', () => {
  it('groups by topic, most recent topic and conversation first', () => {
    const sections = groupByTopic([
      conversation('a', 'Laços', '2026-10-01T10:00:00Z'),
      conversation('b', 'Pilhas', '2026-10-03T10:00:00Z'),
      conversation('c', 'Laços', '2026-10-02T10:00:00Z'),
    ]);

    expect(sections).toEqual([
      {title: 'Pilhas', data: [expect.objectContaining({referenceId: 'b'})]},
      {
        title: 'Laços',
        data: [
          expect.objectContaining({referenceId: 'c'}),
          expect.objectContaining({referenceId: 'a'}),
        ],
      },
    ]);
  });

  it('puts conversations without a topic under one heading', () => {
    const sections = groupByTopic([
      conversation('a', '', '2026-10-01T10:00:00Z'),
      conversation('b', '  ', '2026-10-02T10:00:00Z'),
    ]);

    expect(sections).toHaveLength(1);
    expect(sections[0].title).toBe(NO_TOPIC);
    expect(sections[0].data.map(c => c.referenceId)).toEqual(['b', 'a']);
  });

  it('returns no sections when there are no conversations', () => {
    expect(groupByTopic([])).toEqual([]);
  });
});
