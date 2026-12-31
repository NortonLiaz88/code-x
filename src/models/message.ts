import {Author} from './author';

export enum MessageType {
  Text = 'text',
}

export enum MessageStatus {
  Sended = 'sended',
  Pending = 'pending',
  // Saved on the phone until the connection returns.
  Waiting = 'waiting',
  Failed = 'failed',
}

export interface Message {
  id: string;
  text: string;
  type: MessageType;
  author: Author;
  createdAt?: number;
  status?: MessageStatus;
  /** Why it failed, in the API's words, when it said why. */
  failure?: string;
  /** A whole answer from the tutor's model, which the student can report. */
  generated?: boolean;
}
