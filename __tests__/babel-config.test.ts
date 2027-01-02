import {expect, it} from '@jest/globals';

// babel.config.js also compiles the libraries. With the spread plugin in
// "loose" mode this gave a list holding the iterator itself, and Reanimated's
// start-up check in development builds crashed on it.
it('spreading an iterator gives its items', () => {
  expect([...new Map([['a', 1]]).values()]).toEqual([1]);
});
