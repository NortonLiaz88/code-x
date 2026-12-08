import React, {useState} from 'react';
import {
  StyleSheet,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  View,
} from 'react-native';
import {Call, Eye, EyeSlash, Lock, Sms, User} from 'iconsax-react-native';

import {Fade} from '../Fade';
import {t} from '../../i18n';
import {MessageHelper} from './styles';
import theme from '../../styles/theme';

export type InputIcon = 'user' | 'email' | 'password' | 'phone';

interface DefaultInputProps extends TextInputProps {
  /** Shown inside the field while it is empty, and read by screen readers. */
  label?: string;
  /** The icon at the start. Email, phone and password fields get theirs. */
  icon?: InputIcon;
  messageError?: string | undefined;
  value: any;
  isError: boolean;
}

const ICONS = {user: User, email: Sms, password: Lock, phone: Call};

export const inputColors = {
  accent: theme.colors.primary,
  error: theme.colors.danger,
  fill: theme.colors.ground,
  text: theme.colors.ink,
  hint: theme.colors.muted,
};

function iconFor({
  icon,
  secureTextEntry,
  keyboardType,
}: Pick<DefaultInputProps, 'icon' | 'secureTextEntry' | 'keyboardType'>) {
  if (icon) {
    return icon;
  }
  if (secureTextEntry) {
    return 'password';
  }
  if (keyboardType === 'email-address') {
    return 'email';
  }
  if (keyboardType === 'phone-pad') {
    return 'phone';
  }
  return undefined;
}

/**
 * A filled field with its icon at the start: grey while waiting, green
 * while typing, red with a message under it when something is wrong.
 * Password fields get a button to show what was typed.
 */
const DefaultInput: React.FC<DefaultInputProps> = ({
  label,
  icon,
  isError,
  messageError,
  value,
  secureTextEntry,
  keyboardType,
  multiline,
  placeholder,
  style,
  onFocus,
  onBlur,
  ...rest
}) => {
  const [focus, setFocus] = useState(false);
  const [revealed, setRevealed] = useState(false);

  const filled = value !== undefined && value !== null && `${value}` !== '';
  const color = isError
    ? inputColors.error
    : focus
    ? inputColors.accent
    : filled
    ? inputColors.text
    : inputColors.hint;
  const Icon = ICONS[iconFor({icon, secureTextEntry, keyboardType}) ?? 'user'];
  const hasIcon = !!iconFor({icon, secureTextEntry, keyboardType});
  const RevealIcon = revealed ? Eye : EyeSlash;

  return (
    <View style={styles.wrapper}>
      <View
        style={[
          styles.field,
          multiline && styles.multiline,
          focus && styles.focused,
          isError && styles.error,
        ]}>
        {hasIcon && (
          <Icon color={color} size={20} variant="Bold" style={styles.icon} />
        )}
        <TextInput
          style={[styles.input, multiline && styles.inputMultiline, style]}
          value={value}
          placeholder={placeholder ?? label}
          placeholderTextColor={inputColors.hint}
          accessibilityLabel={label ?? placeholder}
          selectionColor={inputColors.accent}
          cursorColor={inputColors.accent}
          autoCapitalize="none"
          keyboardType={keyboardType}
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
            <RevealIcon color={color} size={20} variant="Bold" />
          </TouchableOpacity>
        )}
      </View>
      <Fade visible={isError && !!messageError}>
        <MessageHelper isError>{messageError}</MessageHelper>
      </Fade>
    </View>
  );
};

export default DefaultInput;

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 16,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    paddingHorizontal: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'transparent',
    backgroundColor: inputColors.fill,
  },
  multiline: {
    alignItems: 'flex-start',
    minHeight: 140,
    paddingVertical: 16,
  },
  focused: {
    borderColor: inputColors.accent,
    backgroundColor: 'rgba(96, 183, 97, 0.08)',
  },
  error: {
    borderColor: inputColors.error,
    backgroundColor: 'rgba(231, 30, 66, 0.08)',
  },
  icon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    paddingVertical: 0,
    color: inputColors.text,
    fontFamily: theme.fonts.semiBold,
    fontSize: 14,
  },
  inputMultiline: {
    minHeight: 108,
  },
});
