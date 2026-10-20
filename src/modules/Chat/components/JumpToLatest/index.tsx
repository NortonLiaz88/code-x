import React, {useEffect, useRef, useState} from 'react';
import {Animated, StyleSheet, TouchableOpacity} from 'react-native';
import {ArrowDown} from 'iconsax-react-native';

import theme from '../../../../styles/theme';
import {useMotion} from '../../../../hooks/useMotion';
import {t} from '../../../../i18n';

interface Props {
  visible: boolean;
  onPress: () => void;
}

/**
 * Shown when a new message arrives while the student is reading further up.
 * It fades in and rises, and fades out the same way.
 */
export const JumpToLatest: React.FC<Props> = ({visible, onPress}) => {
  const {duration, easing, enterOffset} = useMotion();
  const progress = useRef(new Animated.Value(visible ? 1 : 0)).current;
  // Stays mounted until the fade out ends.
  const [mounted, setMounted] = useState(visible);

  useEffect(() => {
    if (visible) {
      setMounted(true);
    }
    const animation = Animated.timing(progress, {
      toValue: visible ? 1 : 0,
      duration: duration.medium,
      easing,
      useNativeDriver: true,
    });
    animation.start(({finished}) => {
      if (finished && !visible) {
        setMounted(false);
      }
    });
    return () => animation.stop();
  }, [visible, duration.medium, easing, progress]);

  if (!mounted) {
    return null;
  }

  return (
    <Animated.View
      pointerEvents={visible ? 'auto' : 'none'}
      style={[
        styles.wrapper,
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
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={t('chat.jumpToLatest')}
        onPress={onPress}
        style={styles.button}>
        <ArrowDown color="#fff" size={24} />
      </TouchableOpacity>
    </Animated.View>
  );
};

/** True when the list is scrolled to (or within 80 px of) its end. */
export const isNearBottom = ({
  contentOffset,
  contentSize,
  layoutMeasurement,
}: {
  contentOffset: {y: number};
  contentSize: {height: number};
  layoutMeasurement: {height: number};
}) => contentSize.height - (contentOffset.y + layoutMeasurement.height) < 80;

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    right: 16,
    bottom: 12,
  },
  button: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.active,
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 4,
    shadowOffset: {width: 0, height: 2},
  },
});
