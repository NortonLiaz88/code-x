import React from 'react';
import {Message} from '../../../../models/message';
import {TextMessageComponent} from '../TextMessage';

interface Props {
  item: Message;
  onResend: (message: Message) => void;
}

export const MessageHandler: React.FC<Props> = ({item, onResend}) => (
  <TextMessageComponent item={item} onResend={onResend} key={item.id} />
);
