import React, {useEffect, useRef} from 'react';
import {Animated, Easing, StyleProp, StyleSheet, ViewStyle} from 'react-native';

import {useMotion} from '../../hooks/useMotion';
import {t} from '../../i18n';

interface Props {
  color: string;
  /** Diameter in px. */
  size?: number;
  /** Off when text next to it already says what is loading. */
  announce?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * The app's one loading sign: a dot that slowly fades down and back up,
 * in place of spinners and bouncing dots. Opacity only, one breath every
 * 1.2 s. With Reduce motion on it stays still. Screen readers hear
 * "Carregando".
 */
export const Pulse: React.FC<Props> = ({
  color,
  size = 16,
  announce = true,
  style,
}) => {
  const {reduced, pulse} = useMotion();
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (reduced) {
      opacity.setValue(1);
      return;
    }
    const half = {
      duration: pulse.period / 2,
      easing: Easing.inOut(Easing.sin),
      useNativeDriver: true,
    };
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {...half, toValue: pulse.minOpacity}),
        Animated.timing(opacity, {...half, toValue: 1}),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [reduced, pulse, opacity]);

  return (
    <Animated.View
      accessible={announce}
      accessibilityRole={announce ? 'progressbar' : undefined}
      accessibilityLabel={announce ? t('common.loading') : undefined}
      accessibilityLiveRegion={announce ? 'polite' : 'none'}
      accessibilityElementsHidden={!announce}
      importantForAccessibility={announce ? 'auto' : 'no-hide-descendants'}
      style={[
        styles.dot,
        {width: size, height: size, borderRadius: size / 2},
        {backgroundColor: color, opacity},
        style,
      ]}
    />
  );
};

const styles = StyleSheet.create({
  dot: {alignSelf: 'center'},
});
