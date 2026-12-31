import React from 'react';
import {StyleProp, StyleSheet, Text, TextStyle} from 'react-native';

import {useScreenTitle} from '../../hooks/useScreenTitle';
import theme from '../../styles/theme';

interface Props {
  children: string;
  style?: StyleProp<TextStyle>;
}

/**
 * The big title of the screens without a header bar: welcome, sign-in,
 * passwords and the privacy policy. A heading for screen readers, whose
 * focus goes to it when the screen opens.
 */
export const ScreenTitle: React.FC<Props> = ({children, style}) => (
  <Text
    ref={useScreenTitle()}
    accessibilityRole="header"
    style={[styles.title, style]}>
    {children}
  </Text>
);

const styles = StyleSheet.create({
  title: {
    fontFamily: theme.fonts.extraBold,
    fontSize: 28,
    lineHeight: 34,
    color: theme.colors.ink,
    paddingTop: 8,
    paddingHorizontal: 20,
  },
});

export default ScreenTitle;
