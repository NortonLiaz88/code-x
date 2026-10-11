import {Author} from './author';

export enum MessageType {
  Text = 'text',
}

export enum MessageStatus {
  Sended = 'sended',
  Pending = 'pending',
  Failed = 'failed',
}

export interface Message {
  id: string;
  text: string;
  type: MessageType;
  author: Author;
  createdAt?: number;
  status?: MessageStatus;
}
