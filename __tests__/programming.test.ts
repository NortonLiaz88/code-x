import {expect, it} from '@jest/globals';
import {concepts, translateConcepts} from '../src/utils/programming';

it('translates every concept shown to the student', () => {
  for (const concept of concepts) {
    expect(translateConcepts(concept)).not.toBe(concept);
  }
});

it('translates a known concept to Portuguese', () => {
  expect(translateConcepts('Recursion')).toBe('Recursão');
});
