import React from 'react';
import {Message} from '../../../../models/message';
import {TextMessageComponent} from '../TextMessage';

interface Props {
  item: Message;
}

export const MessageHandler: React.FC<Props> = ({item}) => (
  <TextMessageComponent item={item} key={item.id} />
);
