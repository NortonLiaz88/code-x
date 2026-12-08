import React, {useState} from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  View,
} from 'react-native';
import {Eye, EyeSlash} from 'iconsax-react-native';

import {Fade} from '../Fade';
import {t} from '../../i18n';
import {MessageHelper} from './styles';
import theme from '../../styles/theme';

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
}

export const inputColors = {
  accent: theme.colors.primary,
  error: theme.colors.danger,
  fill: theme.colors.ground,
  text: theme.colors.ink,
  hint: theme.colors.muted,
};

/**
 * A labelled field: the label above, a soft grey box, and one line under
 * it for the hint, which the error replaces while something is wrong. The
 * box turns green while typing and red with an error. Password fields get
 * a button to show what was typed.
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
  onFocus,
  onBlur,
  ...rest
}) => {
  const [focus, setFocus] = useState(false);
  const [revealed, setRevealed] = useState(false);

  const showError = isError && !!messageError;
  const RevealIcon = revealed ? Eye : EyeSlash;

  return (
    <View style={styles.wrapper}>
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
          style={[styles.input, multiline && styles.inputMultiline, style]}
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
          onBlur={event => {
            setFocus(false);
            onBlur?.(event);
          }}
          {...rest}
        />
        {secureTextEntry && (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={
              revealed ? t('common.hidePassword') : t('common.showPassword')
            }
            hitSlop={12}
            onPress={() => setRevealed(shown => !shown)}>
            <RevealIcon
              color={isError ? inputColors.error : inputColors.hint}
              size={20}
            />
          </TouchableOpacity>
        )}
      </View>
      {!!hint && !showError && <MessageHelper>{hint}</MessageHelper>}
      <Fade visible={showError}>
        <MessageHelper isError accessibilityLiveRegion="polite">
          {messageError}
        </MessageHelper>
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
    minHeight: 48,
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
});
