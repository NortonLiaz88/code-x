import AsyncStorage from '@react-native-async-storage/async-storage';
import {beforeEach, describe, expect, it} from '@jest/globals';

import {StreamHttpError} from '../src/modules/Chat/service/event-stream';
import {
  assignConversation,
  classifySendError,
  isDraftConversation,
  loadQueue,
  newDraftConversation,
  saveQueue,
  SendAborted,
} from '../src/modules/Chat/utils/question-queue';

const question = (id: string, conversation: string) => ({
  id,
  text: `pergunta ${id}`,
  conversation,
  createdAt: 1,
});

describe('question queue', () => {
  beforeEach(() => AsyncStorage.clear());

  it('keeps the queue per account across restarts', async () => {
    await saveQueue('1', [question('a', 'ref-1')]);

    expect(await loadQueue('1')).toEqual([question('a', 'ref-1')]);
    expect(await loadQueue('2')).toEqual([]);

    await saveQueue('1', []);
    expect(await loadQueue('1')).toEqual([]);
  });

  it('moves the questions of a draft conversation to its new session', () => {
    const draft = newDraftConversation();
    const queue = [question('a', draft), question('b', 'ref-2')];

    expect(isDraftConversation(draft)).toBe(true);
    expect(assignConversation(queue, draft, 'ref-1')).toEqual([
      question('a', 'ref-1'),
      question('b', 'ref-2'),
    ]);
  });

  it('tells a lost connection from a refused question', () => {
    expect(classifySendError(new Error('Network error'))).toBe('offline');
    expect(classifySendError({isAxiosError: true, code: 'ERR_NETWORK'})).toBe(
      'offline',
    );
    expect(classifySendError(new StreamHttpError(409))).toBe('busy');
    expect(classifySendError({response: {status: 409}})).toBe('busy');
    expect(classifySendError({response: {status: 500}})).toBe('failed');
    expect(classifySendError(new StreamHttpError(404))).toBe('failed');
    expect(classifySendError(new SendAborted())).toBe('retry');
  });
});
