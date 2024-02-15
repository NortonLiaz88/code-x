import {Author} from './author';

export enum MessageType {
  Text = 'text',
  Audio = 'audio',
  File = 'file',
  Transcription = 'transcription',
  CustomText = 'custom_text',
  Loading = 'loading',
}

export enum MessageStatus {
  Seen = 'seen',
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
  uri?: string;
  metadata?: MessageMetadata;
  animated?: boolean;
  enableTranslate: boolean;
}

export interface MessageMetadata {
  duration: number;
  decibels: number[];
}

export interface CustomMessage extends Message {
  backgroundColor?: string;
  borderColor?: string;
  textColor?: string;
  icon?: string;
  customText?: string;
}
