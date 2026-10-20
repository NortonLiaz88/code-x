import {useEffect, useState} from 'react';
import {AccessibilityInfo} from 'react-native';

import {motion} from '../styles/motion';

// The last setting read. Something that mounts later, like a new chat
// message, starts from it instead of animating while it asks again.
let lastKnown = false;

/**
 * The motion values to animate with. With the system Reduce motion setting
 * on, durations and offsets are zero, so every change is instant.
 * The account preference (A-2, A-3) will join here.
 */
export function useMotion() {
  const [reduced, setReduced] = useState(lastKnown);

  useEffect(() => {
    let active = true;
    const update = (enabled: boolean) => {
      lastKnown = enabled;
      setReduced(enabled);
    };
    AccessibilityInfo.isReduceMotionEnabled()
      .then(enabled => active && update(enabled))
      .catch(() => {});
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      update,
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
    pulse: motion.pulse,
  };
}
