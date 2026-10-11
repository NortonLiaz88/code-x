import {describe, expect, it} from '@jest/globals';
import {tutorMarkdown} from '../src/modules/Chat/components/RichText/markdown';

interface Token {
  type: string;
  children: Token[] | null;
}

const parse = (text: string): Token[] => tutorMarkdown.parse(text, {});

const types = (text: string) => parse(text).map(t => t.type);
const inlineTypes = (text: string) =>
  parse(text)
    .flatMap(t => t.children ?? [])
    .map(t => t.type);

describe('tutor Markdown subset', () => {
  it('keeps bold, inline code, lists and fenced code', () => {
    expect(inlineTypes('Um **laço** usa `for`.')).toEqual(
      expect.arrayContaining(['strong_open', 'code_inline']),
    );
    expect(types('- for\n- while')).toContain('bullet_list_open');
    expect(types('```python\nprint(1)\n```')).toContain('fence');
  });

  it('shows headings, tables and HTML as plain paragraphs', () => {
    expect(types('# Título')).not.toContain('heading_open');
    expect(types('| a | b |\n|---|---|\n| 1 | 2 |')).not.toContain(
      'table_open',
    );
    expect(types('<b>oi</b>')).not.toContain('html_block');
  });

  it('does not turn links or images into tappable elements', () => {
    const inline = inlineTypes(
      '[site](https://example.com) ![img](a.png) <https://example.com>',
    );
    expect(inline).not.toContain('link_open');
    expect(inline).not.toContain('image');
  });
});
