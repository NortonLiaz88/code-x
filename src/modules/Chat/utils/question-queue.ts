import AsyncStorage from '@react-native-async-storage/async-storage';
import uuid from 'react-native-uuid';

import {StreamHttpError} from '../service/event-stream';
import {TutorScenario, TutorSubject} from '../models/chat';

/**
 * A question the tutor has not answered yet. It stays on the phone until the
 * API confirms an answer, so it survives losing the connection or closing the
 * app. Its id is sent as clientMessageId, so sending it twice is harmless.
 */
export interface QueuedQuestion {
  id: string;
  text: string;
  // The conversation's referenceId, or a draft key while the conversation
  // was started offline and has no session yet.
  conversation: string;
  createdAt: number;
  // The scenario the student picked for the conversation, if any.
  scenario?: TutorScenario;
  // The subject agent the student picked for the conversation, if any.
  subject?: TutorSubject;
}

const DRAFT_PREFIX = 'draft:';

export const newDraftConversation = (): string =>
  `${DRAFT_PREFIX}${uuid.v4().toString()}`;

export const isDraftConversation = (conversation: string): boolean =>
  conversation.startsWith(DRAFT_PREFIX);

const storageKey = (owner: string) => `@codex:chatQueue:${owner}`;

export const loadQueue = async (owner: string): Promise<QueuedQuestion[]> => {
  try {
    const raw = await AsyncStorage.getItem(storageKey(owner));
    const queue = raw ? JSON.parse(raw) : [];
    return Array.isArray(queue) ? queue : [];
  } catch {
    return [];
  }
};

export const saveQueue = async (
  owner: string,
  queue: QueuedQuestion[],
): Promise<void> => {
  try {
    if (queue.length) {
      await AsyncStorage.setItem(storageKey(owner), JSON.stringify(queue));
    } else {
      await AsyncStorage.removeItem(storageKey(owner));
    }
  } catch {
    // The queue still works in memory; it just won't survive a restart.
  }
};

/** For an account that was deleted: nothing it wrote stays on the phone. */
export const forgetQueues = async (): Promise<void> => {
  const keys = await AsyncStorage.getAllKeys();
  await AsyncStorage.removeMany(
    keys.filter(key => key.startsWith(storageKey(''))),
  );
};

/** Points the questions of a draft conversation at its new session. */
export const assignConversation = (
  queue: QueuedQuestion[],
  draft: string,
  referenceId: string,
): QueuedQuestion[] =>
  queue.map(item =>
    item.conversation === draft ? {...item, conversation: referenceId} : item,
  );

export class SendAborted extends Error {
  constructor() {
    super('Send aborted');
  }
}

/**
 * offline: no answer from the server, keep the question and wait.
 * busy: the same question is still being answered, try again shortly.
 * retry: we stopped it ourselves, send it again.
 * failed: the server refused it; the student can resend by hand.
 */
export type SendOutcome = 'offline' | 'busy' | 'retry' | 'failed';

export const classifySendError = (err: unknown): SendOutcome => {
  if (err instanceof SendAborted) {
    return 'retry';
  }
  const status =
    err instanceof StreamHttpError
      ? err.status
      : (err as any)?.response?.status;
  if (status === 409) {
    return 'busy';
  }
  if (status) {
    return 'failed';
  }
  const code = (err as any)?.code;
  const message = (err as any)?.message;
  if (
    code === 'ERR_NETWORK' ||
    code === 'ECONNABORTED' ||
    message === 'Network Error' ||
    message === 'Network error'
  ) {
    return 'offline';
  }
  return 'failed';
};
