export interface StreamEvent {
  event: string;
  data: string;
}

export class StreamHttpError extends Error {
  constructor(public readonly status: number) {
    super(`Stream request failed with status ${status}`);
  }
}

/** Splits server-sent event text into complete events and the unfinished rest. */
export const readEvents = (
  buffer: string,
): {events: StreamEvent[]; rest: string} => {
  const blocks = buffer.replace(/\r\n/g, '\n').split('\n\n');
  const rest = blocks.pop() ?? '';
  const events: StreamEvent[] = [];
  for (const block of blocks) {
    let event = 'message';
    const data: string[] = [];
    for (const line of block.split('\n')) {
      if (line.startsWith('event:')) {
        event = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        data.push(line.slice(5).trimStart());
      }
    }
    if (data.length) {
      events.push({event, data: data.join('\n')});
    }
  }
  return {events, rest};
};

/**
 * POSTs JSON and reads the server-sent events answer as it arrives.
 * React Native's fetch cannot stream a body, but XMLHttpRequest exposes the
 * partial text on progress, which is enough for SSE.
 */
export const postEventStream = (
  url: string,
  body: unknown,
  headers: Record<string, string>,
  onEvent: (event: StreamEvent) => void,
  signal?: AbortSignal,
): Promise<void> =>
  new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    let seen = 0;
    let buffer = '';

    const drain = (final = false) => {
      if (xhr.status && (xhr.status < 200 || xhr.status >= 300)) {
        return;
      }
      const text = xhr.responseText ?? '';
      buffer += text.slice(seen);
      seen = text.length;
      const {events, rest} = readEvents(final ? `${buffer}\n\n` : buffer);
      buffer = final ? '' : rest;
      events.forEach(onEvent);
    };

    xhr.open('POST', url);
    Object.entries({
      ...headers,
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
    }).forEach(([name, value]) => xhr.setRequestHeader(name, value));
    xhr.onprogress = () => drain();
    xhr.onload = () => {
      if (xhr.status < 200 || xhr.status >= 300) {
        reject(new StreamHttpError(xhr.status));
        return;
      }
      drain(true);
      resolve();
    };
    xhr.onerror = () => reject(new Error('Network error'));
    xhr.onabort = () => reject(new Error('Aborted'));
    signal?.addEventListener('abort', () => xhr.abort());
    xhr.send(JSON.stringify(body));
  });
