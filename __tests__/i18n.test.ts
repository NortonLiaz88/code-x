import {describe, expect, it} from '@jest/globals';

import i18n, {t} from '../src/i18n';
import ptBR from '../src/i18n/pt-BR';

describe('i18n', () => {
  it('starts in Portuguese with the strings loaded', () => {
    expect(i18n.language).toBe('pt-BR');
    expect(t('common.continue')).toBe('Continuar');
    expect(t('validation.maxChars', {max: 500})).toBe(
      'Use até 500 caracteres.',
    );
  });

  it('has no empty strings', () => {
    const walk = (node: object, path: string): string[] =>
      Object.entries(node).flatMap(([key, value]) =>
        typeof value === 'string'
          ? value.trim()
            ? []
            : [`${path}${key}`]
          : walk(value, `${path}${key}.`),
      );
    expect(walk(ptBR, '')).toEqual([]);
  });
});
