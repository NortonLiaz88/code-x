import {useCallback} from 'react';
import {useNavigation} from '@react-navigation/native';

import {announce} from '../utils/screenReader';

/**
 * announce() for a screen that stays alive under others: it says nothing
 * while another screen or another tab is open.
 */
export function useAnnounceHere() {
  const navigation = useNavigation();
  return useCallback(
    (message: string) => {
      if (navigation.isFocused()) {
        announce(message);
      }
    },
    [navigation],
  );
}
