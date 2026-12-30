import React from 'react';
import {StyleSheet, View} from 'react-native';

import theme from '../../../../styles/theme';

/** The circle of an option: filled when it is the chosen one. */
export const ChoiceMark: React.FC<{checked: boolean}> = ({checked}) => (
  <View style={[styles.mark, checked && styles.markChecked]}>
    {checked && <View style={styles.markFill} />}
  </View>
);

const styles = StyleSheet.create({
  mark: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: theme.colors.muted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markChecked: {
    borderColor: theme.colors.primary,
  },
  markFill: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: theme.colors.primary,
  },
});
