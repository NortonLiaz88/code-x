import React from 'react';

import {Fade} from '../../../../components/Fade';
import {Message} from '../../../../models/message';
import {MessageHandler} from '../MessageHandler';
import {LiveMessage} from './live';

interface Props {
  item: Message;
  /** Fades in on mount: the message just arrived. */
  appear: boolean;
  onResend: (message: Message) => void;
}

/**
 * One message in the chat list. Memoized: when the chat renders (a new
 * message, a streamed sentence, a keystroke in the box), only the message
 * that changed renders again. Messages that didn't change keep the same
 * object, and onResend must be stable.
 */
export const MessageRow = React.memo(({item, appear, onResend}: Props) => {
  // Once the row is on screen, whatever the stream adds to it is new.
  const mounted = React.useRef(false);
  React.useEffect(() => {
    mounted.current = true;
  }, []);

  return (
    <Fade appear={appear} duration="long">
      <LiveMessage.Provider value={appear || mounted.current}>
        <MessageHandler item={item} onResend={onResend} />
      </LiveMessage.Provider>
    </Fade>
  );
});
