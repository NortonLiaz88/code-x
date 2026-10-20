import React from 'react';
import {StyleSheet, View} from 'react-native';
import Icon from 'react-native-vector-icons/Feather';

interface Props {
  size?: number;
}

/**
 * A green circle with a white check, for "done": the reset email went out,
 * the new password is saved. Decorative: the text next to it says what
 * happened. Wrap it in Fade to have it appear gently.
 */
export const DoneMark: React.FC<Props> = ({size = 48}) => (
  <View
    accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants"
    style={[
      styles.circle,
      {width: size, height: size, borderRadius: size / 2},
    ]}>
    <Icon name="check" size={size * 0.6} color="#fff" />
  </View>
);

const styles = StyleSheet.create({
  circle: {
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2E7D32',
  },
});
