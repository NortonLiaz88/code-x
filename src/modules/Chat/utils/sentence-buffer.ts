/**
 * Collects streamed answer text and releases it only in whole pieces: a
 * sentence, a list item or a complete code block. The student never sees
 * a half-written word, which keeps the screen calm (no typing effect).
 */
export class SentenceBuffer {
  private pending = '';

  /** Adds streamed text; returns the pieces that are now complete. */
  push(text: string): string {
    this.pending += text;
    const cut = this.lastSafeCut();
    if (cut <= 0) {
      return '';
    }
    const ready = this.pending.slice(0, cut);
    this.pending = this.pending.slice(cut);
    return ready;
  }

  /** Releases whatever is left once the answer is finished. */
  flush(): string {
    const rest = this.pending;
    this.pending = '';
    return rest;
  }

  private lastSafeCut(): number {
    const text = this.pending;
    let cut = 0;
    let inFence = false;
    let inCode = false;
    let lineStart = 0;

    for (let i = 0; i < text.length; i++) {
      if (text.startsWith('```', i) && i === lineStart) {
        inFence = !inFence;
        i += 2;
        continue;
      }
      const char = text[i];
      if (char === '\n') {
        lineStart = i + 1;
        inCode = false;
        if (!inFence) {
          cut = i + 1;
        }
        continue;
      }
      if (inFence) {
        continue;
      }
      if (char === '`') {
        inCode = !inCode;
        continue;
      }
      const next = text[i + 1];
      // A sentence ends at . ! ? or : followed by a space (so "3.5" or
      // "obj.method" never split), but not the "1. " that opens a list item.
      const listMarker = /^\d+$/.test(text.slice(lineStart, i));
      if (!inCode && !listMarker && '.!?:'.includes(char) && next === ' ') {
        cut = i + 2;
      }
    }
    return cut;
  }
}
