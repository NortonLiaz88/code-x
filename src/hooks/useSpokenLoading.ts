import {useEffect, useRef} from 'react';

import {t} from '../i18n';
import {announce} from '../utils/screenReader';

/**
 * Tells a screen reader that what the student pressed is on its way. Its
 * end is said by what comes of it: another screen, a message, an error.
 *
 * Give the button the handler it returns: a button that loads without
 * having been pressed, as when its screen refreshes, says nothing.
 */
export function useSpokenLoading<Args extends unknown[]>(
  loading: boolean,
  onPress?: (...args: Args) => void,
) {
  const pressed = useRef(false);
  useEffect(() => {
    if (!loading) {
      return;
    }
    if (pressed.current) {
      announce(t('common.loading'));
    }
    pressed.current = false;
  }, [loading]);

  return (
    onPress &&
    ((...args: Args) => {
      pressed.current = true;
      onPress(...args);
    })
  );
}
