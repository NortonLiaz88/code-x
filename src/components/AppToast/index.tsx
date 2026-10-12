import React from 'react';
import Toast, {
  BaseToastProps,
  ErrorToast,
  SuccessToast,
  ToastConfig,
} from 'react-native-toast-message';

// The app shows toasts as 'customError' and 'customSuccess'.
const config: ToastConfig = {
  customError: (props: BaseToastProps) => (
    <ErrorToast {...props} text1NumberOfLines={2} text2NumberOfLines={3} />
  ),
  customSuccess: (props: BaseToastProps) => (
    <SuccessToast {...props} text1NumberOfLines={2} text2NumberOfLines={3} />
  ),
};

/** Rendered once, last in the tree, so toasts show above every screen. */
export default function AppToast() {
  return <Toast config={config} />;
}
