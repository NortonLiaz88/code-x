import React from 'react';
import {Message} from '../../../../models/message';
import {TextMessageComponent} from '../TextMessage';

interface Props {
  item: Message;
  onResend: (message: Message) => void;
  onReport: (message: Message) => void;
}

export const MessageHandler: React.FC<Props> = ({item, onResend, onReport}) => (
  <TextMessageComponent
    item={item}
    onResend={onResend}
    onReport={onReport}
    key={item.id}
  />
);
