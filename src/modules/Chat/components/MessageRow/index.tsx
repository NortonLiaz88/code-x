import React from 'react';

import {Fade} from '../../../../components/Fade';
import {Message} from '../../../../models/message';
import {MessageHandler} from '../MessageHandler';

interface Props {
  item: Message;
  /** Fades in on mount: the message just arrived. */
  appear: boolean;
  onResend: (message: Message) => void;
  onReport: (message: Message) => void;
}

/**
 * One message in the chat list. Memoized: when the chat renders (a new
 * message, a streamed sentence, a keystroke in the box), only the message
 * that changed renders again. Messages that didn't change keep the same
 * object, and onResend and onReport must be stable.
 */
export const MessageRow = React.memo(
  ({item, appear, onResend, onReport}: Props) => (
    <Fade appear={appear}>
      <MessageHandler item={item} onResend={onResend} onReport={onReport} />
    </Fade>
  ),
);
