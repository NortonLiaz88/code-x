import {describe, expect, it} from '@jest/globals';
import {SentenceBuffer} from '../src/modules/Chat/utils/sentence-buffer';

const ANSWER =
  'Uma **pilha** guarda itens. O último a entrar sai primeiro.\n' +
  '- `push` adiciona: no topo.\n' +
  '```python\npilha = []\npilha.append(1)\n```\n' +
  'Use `lista.pop()` para remover. O valor 3.5 não divide a frase.';

/** Streams the answer in chunks of the given size; returns what was shown each time. */
const stream = (size: number) => {
  const buffer = new SentenceBuffer();
  const shown: string[] = [];
  for (let i = 0; i < ANSWER.length; i += size) {
    const piece = buffer.push(ANSWER.slice(i, i + size));
    if (piece) {
      shown.push(piece);
    }
  }
  const rest = buffer.flush();
  if (rest) {
    shown.push(rest);
  }
  return shown;
};

describe('SentenceBuffer', () => {
  it('rebuilds the whole answer for any chunk size', () => {
    for (let size = 1; size <= 20; size++) {
      expect(stream(size).join('')).toBe(ANSWER);
    }
  });

  it('only ever shows whole sentences, list items and code blocks', () => {
    for (let size = 1; size <= 20; size++) {
      const shown = stream(size);
      let visible = '';
      for (const piece of shown.slice(0, -1)) {
        visible += piece;
        // Everything visible so far ends at a sentence or line boundary.
        expect(visible).toMatch(/([.!?:] |\n)$/);
        // A code block is never shown half open.
        expect((visible.match(/```/g) ?? []).length % 2).toBe(0);
      }
    }
  });

  it('keeps a numbered list marker with its item', () => {
    const buffer = new SentenceBuffer();

    expect(buffer.push('1. Crie a lista')).toBe('');
    expect(buffer.push('.\n2. Use')).toBe('1. Crie a lista.\n');
  });

  it('does not split inside inline code or a decimal number', () => {
    const buffer = new SentenceBuffer();

    expect(buffer.push('Use `a. b` e 3.5 aqui')).toBe('');
    expect(buffer.push('. Fim')).toBe('Use `a. b` e 3.5 aqui. ');
    expect(buffer.flush()).toBe('Fim');
  });
});
