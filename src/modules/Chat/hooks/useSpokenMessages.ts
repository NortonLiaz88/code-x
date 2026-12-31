import {useEffect, useRef} from 'react';

import {t} from '../../../i18n';
import {Message, MessageStatus} from '../../../models/message';
import {announce} from '../../../utils/screenReader';
import {spokenMarkdown} from '../components/RichText/spoken';
import {STUDENT_ID} from './useMessage';

/** What there is to say about a message, and a key to say it only once. */
const newsOf = (
  message: Message,
  answering: boolean,
): {key: string; words: string} | null => {
  if (message.author.id === STUDENT_ID) {
    return message.status === MessageStatus.Failed
      ? {
          key: `${message.id} failed`,
          words: message.failure
            ? t('chat.failedSpoken', {reason: message.failure})
            : t('chat.notSentSpoken'),
        }
      : message.status === MessageStatus.Waiting
      ? {key: `${message.id} waiting`, words: t('chat.waiting')}
      : null;
  }
  if (message.generated) {
    return {
      key: message.id,
      words: t('chat.spokenAnswer', {text: spokenMarkdown(message.text)}),
    };
  }
  // The app's own words, such as an agent saying hello. While the tutor
  // answers it is the start of the answer: it is said once it is whole.
  return answering ? null : {key: message.id, words: message.text};
};

/**
 * Tells a screen reader what happens in the conversation by itself: the
 * tutor's answer once it is whole, a question that wasn't sent or that
 * waits for the connection. Each once. A conversation that was opened or
 * is on screen from the start is not read out: the student goes through it.
 *
 * `listening` is false while another screen is over the chat.
 */
export function useSpokenMessages(
  messages: Message[],
  answering: boolean,
  listening: () => boolean,
) {
  const shown = useRef<Set<string> | null>(null);
  const said = useRef(new Set<string>());

  useEffect(() => {
    const before = shown.current;
    shown.current = new Set(messages.map(message => message.id));
    const news = messages
      .map(message => newsOf(message, answering))
      .filter(item => item !== null)
      .filter(({key}) => !said.current.has(key));
    news.forEach(({key}) => said.current.add(key));

    if (!before || !news.length || !listening()) {
      return;
    }
    if (messages.some(({id}) => before.has(id))) {
      announce(news.map(({words}) => words).join(' '));
    } else if (before.size > 1 && !messages.some(each => each.generated)) {
      // Started over: what the tutor asks now.
      announce(news[news.length - 1]!.words);
    }
  }, [messages, answering, listening]);
}
