import React from 'react';
import Toast, {
  BaseToastProps,
  ErrorToast,
  SuccessToast,
  ToastConfig,
} from 'react-native-toast-message';
import {StyleSheet, View} from 'react-native';

import {DoneMark} from '../DoneMark';
import theme from '../../styles/theme';

// The app shows toasts as 'customError' and 'customSuccess'. The
// library's grey second line is about 2.8:1, so both lines use the
// app's text colours, and the side stripe its red or green.
const config: ToastConfig = {
  customError: (props: BaseToastProps) => (
    <ErrorToast
      {...props}
      style={styles.error}
      text1Style={styles.text1}
      text2Style={styles.text2}
      text1NumberOfLines={2}
      text2NumberOfLines={3}
    />
  ),
  customSuccess: (props: BaseToastProps) => (
    <SuccessToast
      {...props}
      style={styles.success}
      text1Style={styles.text1}
      text2Style={styles.text2}
      text1NumberOfLines={2}
      text2NumberOfLines={3}
      renderLeadingIcon={() => (
        <View style={styles.icon}>
          <DoneMark size={28} />
        </View>
      )}
    />
  ),
};

const styles = StyleSheet.create({
  icon: {justifyContent: 'center', paddingLeft: 12},
  // The library's toast is a fixed 60 dp: let two lines of title and
  // three of message fit instead of being cut.
  error: {
    height: 'auto',
    minHeight: 60,
    paddingVertical: 10,
    borderLeftColor: theme.colors.danger,
  },
  success: {
    height: 'auto',
    minHeight: 60,
    paddingVertical: 10,
    borderLeftColor: theme.colors.primary,
  },
  text1: {
    fontFamily: theme.fonts.extraBold,
    fontSize: 15,
    color: theme.colors.ink,
  },
  text2: {
    fontFamily: theme.fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: theme.colors.text,
  },
});

/** Rendered once, last in the tree, so toasts show above every screen. */
export default function AppToast() {
  return <Toast config={config} />;
}
