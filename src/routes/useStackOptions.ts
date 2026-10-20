import {useMemo} from 'react';
import {NativeStackNavigationOptions} from '@react-navigation/native-stack';

import {useMotion} from '../hooks/useMotion';

/**
 * Options for every stack: no native header, and screens that fade in
 * with a short upward slide, going back the same way. Instant with Reduce
 * motion on. The duration applies on iOS; Android uses its own short
 * fade for this animation.
 */
export function useStackOptions(): NativeStackNavigationOptions {
  const {reduced, duration} = useMotion();
  return useMemo(
    () => ({
      headerShown: false,
      animation: reduced ? 'none' : 'fade_from_bottom',
      animationDuration: duration.medium,
    }),
    [reduced, duration.medium],
  );
}
