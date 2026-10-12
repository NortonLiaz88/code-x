import {afterEach, beforeEach, describe, expect, it} from '@jest/globals';
import {
  postEventStream,
  readEvents,
} from '../src/modules/Chat/service/event-stream';

class FakeXhr {
  static last: FakeXhr;
  status = 0;
  responseText = '';
  headers: Record<string, string> = {};
  body = '';
  onprogress?: () => void;
  onload?: () => void;
  onerror?: () => void;
  onabort?: () => void;

  constructor() {
    FakeXhr.last = this;
  }
  open() {}
  setRequestHeader(name: string, value: string) {
    this.headers[name] = value;
  }
  send(body: string) {
    this.body = body;
  }
  abort() {
    this.onabort?.();
  }
  receive(text: string) {
    this.status = 200;
    this.responseText += text;
    this.onprogress?.();
  }
  finish(status = 200) {
    this.status = status;
    this.onload?.();
  }
}

describe('readEvents', () => {
  it('returns complete events and keeps the unfinished rest', () => {
    const {events, rest} = readEvents(
      'event: delta\ndata: {"text":"Oi"}\n\nevent: done\ndata: {"answer"',
    );
    expect(events).toEqual([{event: 'delta', data: '{"text":"Oi"}'}]);
    expect(rest).toBe('event: done\ndata: {"answer"');
  });

  it('joins multi-line data and accepts CRLF', () => {
    const {events} = readEvents('data: a\r\ndata: b\r\n\r\n');
    expect(events).toEqual([{event: 'message', data: 'a\nb'}]);
  });
});

describe('postEventStream', () => {
  const realXhr = (global as any).XMLHttpRequest;
  beforeEach(() => {
    (global as any).XMLHttpRequest = FakeXhr;
  });
  afterEach(() => {
    (global as any).XMLHttpRequest = realXhr;
  });

  it('delivers events as chunks arrive, even split mid-event', async () => {
    const seen: string[] = [];
    const done = postEventStream(
      'http://x/stream',
      {q: 1},
      {Authorization: 'Bearer t'},
      e => seen.push(`${e.event}:${e.data}`),
    );
    const xhr = FakeXhr.last;
    xhr.receive('event: delta\ndata: {"text":"Uma "}\n\nevent: del');
    expect(seen).toEqual(['delta:{"text":"Uma "}']);
    xhr.receive('ta\ndata: {"text":"pilha."}\n\nevent: done\ndata: {}');
    xhr.finish();
    await done;

    expect(seen).toEqual([
      'delta:{"text":"Uma "}',
      'delta:{"text":"pilha."}',
      'done:{}',
    ]);
    expect(xhr.headers.Authorization).toBe('Bearer t');
    expect(JSON.parse(xhr.body)).toEqual({q: 1});
  });

  it('rejects with the status when the server refuses', async () => {
    const done = postEventStream('http://x/stream', {}, {}, () => {});
    FakeXhr.last.finish(404);
    await expect(done).rejects.toMatchObject({status: 404});
  });
});
