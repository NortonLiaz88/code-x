import React, {useContext} from 'react';
import {KeyboardAvoidingView, StyleSheet} from 'react-native';
import {SafeAreaInsetsContext} from 'react-native-safe-area-context';

interface Props {
  children: React.ReactNode;
}

/**
 * Holds a screen with fields and gives up the keyboard's room at the
 * bottom, so the field being typed in and the button can be scrolled into
 * view, also with a large font. The app draws edge to edge, so Android
 * doesn't resize the window for the keyboard. The keyboard's place counts
 * from the top of the window and this view starts under the status bar
 * (App.tsx pads it): the offset is that gap, as in the chat.
 */
export const KeyboardRoom: React.FC<Props> = ({children}) => {
  const insets = useContext(SafeAreaInsetsContext);
  return (
    <KeyboardAvoidingView
      style={styles.fill}
      behavior="padding"
      keyboardVerticalOffset={insets?.top ?? 0}>
      {children}
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  fill: {flex: 1},
});

export default KeyboardRoom;
