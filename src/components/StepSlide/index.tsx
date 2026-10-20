import React, {useEffect, useRef} from 'react';
import {Animated} from 'react-native';

import {useMotion} from '../../hooks/useMotion';

interface Props {
  /** 1 when moving forward, -1 when going back. */
  direction: 1 | -1;
  children: React.ReactNode;
}

// How far a new step travels sideways as it fades in.
const OFFSET = 24;

/**
 * A step of a flow. Give it a new key for each step: it comes in from the
 * side it is travelling from (from the right going forward, from the left
 * going back) as it fades in. Instant with Reduce motion on.
 */
export const StepSlide: React.FC<Props> = ({direction, children}) => {
  const {reduced, duration, easing} = useMotion();
  const progress = useRef(new Animated.Value(reduced ? 1 : 0)).current;

  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: duration.medium,
      easing,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
    // Only on mount: each step is a new instance.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Animated.View
      style={{
        opacity: progress,
        transform: [
          {
            translateX: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [reduced ? 0 : direction * OFFSET, 0],
            }),
          },
        ],
      }}>
      {children}
    </Animated.View>
  );
};
