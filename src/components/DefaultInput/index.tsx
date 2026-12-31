import React, {useEffect, useState} from 'react';
import {
  HostInstance,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import {Eye, EyeSlash} from 'iconsax-react-native';

import {Fade} from '../Fade';
import {t} from '../../i18n';
import {MessageHelper} from './styles';
import theme from '../../styles/theme';
import {announce} from '../../utils/screenReader';
import {Touchable} from '../Touchable';

interface DefaultInputProps extends TextInputProps {
  /**
   * Shown above the field at all times, so a filled field still says what
   * it is, and read by screen readers as the field's name.
   */
  label?: string;
  /** A short rule or tip under the field, such as the password rule. */
  hint?: string;
  messageError?: string | undefined;
  value: any;
  isError: boolean;
  /** The whole field, for a form to bring it into view. */
  place?: React.Ref<HostInstance>;
  /** Never says its error by itself: something else does, as on Login. */
  quiet?: boolean;
}

export const inputColors = {
  accent: theme.colors.primary,
  error: theme.colors.danger,
  fill: theme.colors.ground,
  text: theme.colors.ink,
  hint: theme.colors.muted,
};

const FIELD_HEIGHT = 48;
const REVEAL_TOUCH = 48;
const REVEAL_ICON = 20;

/**
 * A labelled field: the label above, a soft grey box, and one line under
 * it for the hint, which the error replaces while something is wrong. The
 * box turns green while typing and red with an error. Password fields get
 * a button to show what was typed.
 *
 * A screen reader hears the error when the student leaves the field, once
 * and with the field's name, and not while they type. A form that can't be
 * sent says its first error itself: see useFirstError.
 */
const DefaultInput: React.FC<DefaultInputProps> = ({
  label,
  hint,
  isError,
  messageError,
  value,
  secureTextEntry,
  multiline,
  placeholder,
  style,
  place,
  quiet,
  onFocus,
  onBlur,
  ...rest
}) => {
  const [focus, setFocus] = useState(false);
  const [revealed, setRevealed] = useState(false);

  const showError = isError && !!messageError;

  // Counts the times the field was left. Leaving it can be what checks
  // it, so the count goes up after that, together with the error.
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (left && showError && !quiet) {
      announce([label, messageError].filter(Boolean).join(': '));
    }
    // Only when it is left, not as the error changes under the fingers.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left]);
  const RevealIcon = revealed ? Eye : EyeSlash;

  return (
    <View ref={place} style={styles.wrapper}>
      {!!label && (
        // The field already carries the label for screen readers.
        <Text
          style={styles.label}
          importantForAccessibility="no"
          accessibilityElementsHidden>
          {label}
        </Text>
      )}
      <View
        style={[
          styles.field,
          multiline && styles.multiline,
          focus && styles.focused,
          isError && styles.error,
        ]}>
        <TextInput
          style={[
            styles.input,
            multiline ? styles.inputMultiline : styles.inputLine,
            !multiline && (focus || isError) && styles.inputLineThick,
            style,
          ]}
          value={value}
          placeholder={placeholder}
          placeholderTextColor={inputColors.hint}
          accessibilityLabel={label ?? placeholder}
          // Read after the name: the error while there is one, else the hint.
          accessibilityHint={showError ? messageError : hint}
          selectionColor={inputColors.accent}
          cursorColor={inputColors.accent}
          autoCapitalize="none"
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
          secureTextEntry={secureTextEntry && !revealed}
          onFocus={event => {
            setFocus(true);
            onFocus?.(event);
          }}
          onBlur={async event => {
            setFocus(false);
            await onBlur?.(event);
            setLeft(times => times + 1);
          }}
          {...rest}
        />
        {secureTextEntry && (
          <Touchable
            accessibilityRole="button"
            accessibilityLabel={
              revealed ? t('common.hidePassword') : t('common.showPassword')
            }
            onPress={() => setRevealed(shown => !shown)}
            style={styles.reveal}>
            <RevealIcon
              color={isError ? inputColors.error : inputColors.hint}
              size={REVEAL_ICON}
            />
          </Touchable>
        )}
      </View>
      {!!hint && !showError && <MessageHelper>{hint}</MessageHelper>}
      <Fade visible={showError}>
        <MessageHelper isError>{messageError}</MessageHelper>
      </Fade>
    </View>
  );
};

export default DefaultInput;

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: theme.spacing.l,
  },
  label: {
    ...theme.type.label,
    color: theme.colors.ink,
    marginBottom: 6,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: FIELD_HEIGHT,
    paddingHorizontal: 14,
    borderRadius: theme.radii.field,
    borderWidth: 1,
    borderColor: theme.colors.lineStrong,
    backgroundColor: inputColors.fill,
  },
  multiline: {
    alignItems: 'flex-start',
    minHeight: 140,
    paddingVertical: theme.spacing.m,
  },
  // Thicker borders on focus and error, so the state shows by more than
  // colour. Padding shrinks by the extra width so the text does not move.
  focused: {
    borderWidth: 2,
    paddingHorizontal: 13,
    borderColor: inputColors.accent,
    backgroundColor: theme.colors.surface,
  },
  error: {
    borderWidth: 2,
    paddingHorizontal: 13,
    borderColor: inputColors.error,
    backgroundColor: theme.colors.surface,
  },
  input: {
    flex: 1,
    paddingVertical: 0,
    color: inputColors.text,
    fontFamily: theme.fonts.regular,
    fontSize: 16,
  },
  inputMultiline: {
    minHeight: 108,
  },
  // As tall as the box, over its borders: a tap anywhere in the box types.
  inputLine: {
    minHeight: FIELD_HEIGHT,
    marginVertical: -1,
  },
  inputLineThick: {
    marginVertical: -2,
  },
  // 48 dp to touch around the 20 dp eye, without moving it.
  reveal: {
    width: REVEAL_TOUCH,
    height: REVEAL_TOUCH,
    margin: (REVEAL_ICON - REVEAL_TOUCH) / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
