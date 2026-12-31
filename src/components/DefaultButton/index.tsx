import React from 'react';
import {StyleSheet, Text, TouchableOpacityProps} from 'react-native';
import {Container} from './styles';
import {Pulse} from '../Pulse';
import {useSpokenLoading} from '../../hooks/useSpokenLoading';
import theme from '../../styles/theme';

export type ButtonType = 'PRIMARY' | 'SECONDARY' | 'ERROR' | 'SUCCESS';

interface Props extends TouchableOpacityProps {
  title: string;
  /**
   * PRIMARY: the one main action, filled green. SECONDARY: other actions,
   * soft green. ERROR: something that deletes or cannot be undone, red
   * outline. SUCCESS is kept for older screens and looks like PRIMARY.
   */
  type: ButtonType;
  loading?: boolean;
}

interface Look {
  background: string;
  text: string;
  border?: string;
}

// Every pair passes WCAG AA (4.5:1) for 16 sp text.
export const BUTTON_LOOKS: Record<ButtonType | 'DISABLED', Look> = {
  PRIMARY: {background: theme.colors.primary, text: theme.colors.onPrimary},
  SUCCESS: {background: theme.colors.primary, text: theme.colors.onPrimary},
  SECONDARY: {background: theme.colors.tint, text: theme.colors.primary},
  ERROR: {
    background: theme.colors.surface,
    text: theme.colors.danger,
    border: theme.colors.danger,
  },
  DISABLED: {background: theme.colors.disabled, text: theme.colors.muted},
};

const DefaultButton: React.FC<Props> = ({
  title,
  type,
  loading,
  disabled,
  style,
  onPress,
  ...rest
}: Props) => {
  const look = BUTTON_LOOKS[disabled ? 'DISABLED' : type];
  const press = useSpokenLoading(!!loading, onPress ?? undefined);

  return (
    // Dims a little when pressed instead of almost vanishing.
    <Container
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{disabled: !!disabled, busy: !!loading}}
      disabled={disabled}
      style={[
        styles.button,
        {backgroundColor: look.background},
        look.border ? [styles.outline, {borderColor: look.border}] : null,
        style,
      ]}
      {...rest}
      onPress={press}>
      {loading ? (
        // Part of the button, not a second thing to find inside it.
        <Pulse color={look.text} announce={false} />
      ) : (
        <Text style={[styles.text, {color: look.text}]}>{title}</Text>
      )}
    </Container>
  );
};

const styles = StyleSheet.create({
  button: {
    borderRadius: theme.radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.xl,
  },
  outline: {
    borderWidth: 1.5,
  },
  text: {
    fontFamily: theme.fonts.extraBold,
    fontSize: 16,
    textAlign: 'center',
  },
});

export default DefaultButton;
