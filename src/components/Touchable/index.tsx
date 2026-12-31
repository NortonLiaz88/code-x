import React from 'react';
import {
  Pressable,
  PressableProps,
  StyleProp,
  TouchableOpacity,
  TouchableOpacityProps,
  ViewStyle,
} from 'react-native';

import {useMotion} from '../../hooks/useMotion';

// What TouchableOpacity dims to when nothing else is asked for.
const DIMMED = 0.2;

/**
 * TouchableOpacity for this app: it dims while it is pressed. React
 * Native's own always fades back over 250 ms, so with Reduce motion on
 * this one dims and comes back at once instead.
 */
export const Touchable: React.FC<TouchableOpacityProps> = props => {
  const {reduced} = useMotion();
  if (!reduced) {
    return <TouchableOpacity {...props} />;
  }
  const {activeOpacity = DIMMED, style, ...rest} = props;
  return (
    <Pressable
      {...(rest as PressableProps)}
      style={({pressed}) => [
        style as StyleProp<ViewStyle>,
        pressed && {opacity: activeOpacity},
      ]}
    />
  );
};
