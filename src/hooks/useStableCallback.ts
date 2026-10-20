import {useCallback, useLayoutEffect, useRef} from 'react';

/**
 * A function that never changes but always calls the latest fn. For
 * handlers passed to memoized components: a new handler on every render
 * would render them again each time.
 */
export function useStableCallback<Args extends unknown[], Result>(
  fn: (...args: Args) => Result,
): (...args: Args) => Result {
  const latest = useRef(fn);
  useLayoutEffect(() => {
    latest.current = fn;
  });
  return useCallback((...args: Args) => latest.current(...args), []);
}
