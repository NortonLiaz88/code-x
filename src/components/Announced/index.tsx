import React from 'react';
import {View} from 'react-native';

interface Props {
  children?: React.ReactNode;
}

/**
 * A place where words appear by themselves: an error under a field, a
 * notice. A screen reader says what appears in it. Keep it on the screen
 * also while it is empty: Android announces what changes inside a live
 * region, not a live region that is itself new.
 */
export const Announced: React.FC<Props> = ({children}) => (
  <View accessibilityLiveRegion="polite">{children}</View>
);

export default Announced;
