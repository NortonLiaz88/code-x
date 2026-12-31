import {useEffect} from 'react';

import {t} from '../i18n';
import {announce} from '../utils/screenReader';

/**
 * Tells a screen reader that what the student pressed is on its way. Its
 * end is said by what comes of it: another screen, a message, an error.
 */
export function useSpokenLoading(loading: boolean) {
  useEffect(() => {
    if (loading) {
      announce(t('common.loading'));
    }
  }, [loading]);
}
