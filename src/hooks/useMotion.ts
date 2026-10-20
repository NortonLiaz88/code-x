import {useEffect, useState} from 'react';
import {AccessibilityInfo} from 'react-native';

import {motion} from '../styles/motion';

/**
 * The motion values to animate with. With the system Reduce motion setting
 * on, durations and offsets are zero, so every change is instant.
 * The account preference (A-2, A-3) will join here.
 */
export function useMotion() {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then(enabled => active && setReduced(enabled))
      .catch(() => {});
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setReduced,
    );
    return () => {
      active = false;
      subscription?.remove();
    };
  }, []);

  return {
    reduced,
    easing: motion.easing,
    duration: reduced ? {short: 0, medium: 0} : motion.duration,
    enterOffset: reduced ? 0 : motion.enterOffset,
  };
}
