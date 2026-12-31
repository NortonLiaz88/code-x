/**
 * Every usage event the app may send, and the question of the team it
 * answers. An event that answers no question doesn't belong here. There
 * is no event per screen and none about time: how long a student takes
 * is theirs.
 *
 * Values are short names from the code and the lesson store (a kind of
 * lesson, a topic), never something the student typed, and never who
 * the student is.
 */
export type UsageEvents = {
  /** Which kinds of lesson and which units do students reach? */
  lesson_opened: {kind: string; unit: string};
  /**
   * Which lessons are too hard? `outcome` says how it ended: right the
   * first time, right after trying again, the student asked to see the
   * answer, or (an explanation) it was read. Never the answer itself.
   */
  lesson_finished: {
    kind: string;
    unit: string;
    outcome: 'first_try' | 'later_try' | 'answer_shown' | 'read';
  };
  /** Do students use the tutor? Never what was written. */
  tutor_conversation_started: Record<string, never>;
};

export type UsageEvent = keyof UsageEvents;

/** A name as Analytics takes it: lower case, letters, digits, `_`. */
export const eventValue = (value: unknown): string =>
  String(value ?? 'none')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .slice(0, 40);
