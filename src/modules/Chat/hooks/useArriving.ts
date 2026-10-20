import {useEffect, useRef} from 'react';

/**
 * Ids of the messages that just arrived, to fade them in. A conversation
 * opening or starting over replaces the whole list, and those messages
 * appear at once, as do the ones on screen when the chat opens.
 */
export function useArriving(messages: {id: string}[]) {
  const shown = useRef<Set<string> | null>(null);
  const added = shown.current
    ? messages.filter(message => !shown.current!.has(message.id))
    : [];
  const kept = messages.length - added.length;

  useEffect(() => {
    shown.current = new Set(messages.map(message => message.id));
  }, [messages]);

  return new Set(
    kept > 0 && added.length <= 3 ? added.map(message => message.id) : [],
  );
}
