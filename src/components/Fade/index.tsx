import React, {useEffect, useRef, useState} from 'react';
import {Animated, StyleProp, ViewStyle} from 'react-native';

import {useMotion} from '../../hooks/useMotion';
import {motion} from '../../styles/motion';

interface Props {
  /** Fades in when it turns true, and out when it turns false. */
  visible?: boolean;
  /** Also fades in on mount. Off for what is already there when a view opens. */
  appear?: boolean;
  /** Fades out before going away. Off when something else takes its place. */
  exit?: boolean;
  /** How long the fade takes. */
  duration?: keyof typeof motion.duration;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/**
 * Fades its children in as they rise into place, and out the same way.
 * With Reduce motion on they appear and go at once.
 */
export const Fade: React.FC<Props> = ({
  visible = true,
  appear = true,
  exit = true,
  duration = 'medium',
  style,
  children,
}) => {
  const {duration: durations, easing, enterOffset} = useMotion();
  const ms = durations[duration];
  const progress = useRef(
    new Animated.Value(visible && !appear ? 1 : 0),
  ).current;
  // Stays mounted until the fade out ends, showing what it showed last.
  const [mounted, setMounted] = useState(visible);
  const shown = useRef(children);
  if (visible) {
    shown.current = children;
  }

  useEffect(() => {
    if (visible) {
      setMounted(true);
    } else if (!exit) {
      progress.setValue(0);
      setMounted(false);
      return;
    }
    const animation = Animated.timing(progress, {
      toValue: visible ? 1 : 0,
      duration: ms,
      easing,
      useNativeDriver: true,
    });
    animation.start(({finished}) => {
      if (finished && !visible) {
        setMounted(false);
      }
    });
    return () => animation.stop();
  }, [visible, exit, ms, easing, progress]);

  if (!mounted) {
    return null;
  }

  return (
    <Animated.View
      pointerEvents={visible ? 'auto' : 'none'}
      style={[
        style,
        {
          opacity: progress,
          transform: [
            {
              translateY: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [enterOffset, 0],
              }),
            },
          ],
        },
      ]}>
      {shown.current}
    </Animated.View>
  );
};
