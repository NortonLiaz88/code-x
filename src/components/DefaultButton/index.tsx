/* eslint-disable react-hooks/exhaustive-deps */
import React, {useMemo} from 'react';
import {StyleSheet, Text, TouchableOpacityProps} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {Container} from './styles';
import {Pulse} from '../Pulse';
import theme from '../../styles/theme';

interface Props extends TouchableOpacityProps {
  title: string;
  type: 'PRIMARY' | 'SECONDARY' | 'ERROR' | 'SUCCESS';
  loading?: boolean;
}

// Text colours meet WCAG AA (4.5:1) on their background. Secondary and
// error buttons share one outlined look so the screen reads as one set;
// only the colour tells them apart.
const SECONDARY_TEXT = '#2E7D32';
const ERROR_TEXT = '#B3261E';

const styles = StyleSheet.create({
  linearGradient: {
    flex: 1,
    borderRadius: 56,
    justifyContent: 'center',
  },
  outlined: {
    borderWidth: 2,
    borderColor: SECONDARY_TEXT,
  },
  outlinedDisabled: {
    borderWidth: 2,
    borderColor: '#9E9E9E',
  },
  outlinedError: {
    borderWidth: 2,
    borderColor: ERROR_TEXT,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    backgroundColor: 'transparent',
    textAlignVertical: 'center',
  },
  buttonTextPrimary: {
    color: '#ffffff',
  },
  buttonTextSecondary: {
    color: SECONDARY_TEXT,
  },
  buttonTextError: {
    color: ERROR_TEXT,
  },
  buttonTextDisabled: {
    color: '#616161',
  },
});

const DefaultButton: React.FC<Props> = ({
  title,
  type,
  loading,
  disabled,
  ...rest
}: Props) => {
  const primaryColors = [theme.colors.primary, theme.colors.primary];
  const secondaryColors = ['#FFFFFF', '#FFFFFF'];
  const disabledColors = ['#D9D9D9', '#D9D9D9'];

  const primaryLocation = [0.2, 0.5];
  const secondaryLocation = [0.1, 0.8];

  const primaryAngle = 98;
  const secondaryAngle = 101;

  const backgroundColor = useMemo(() => {
    if (type === 'PRIMARY') {
      return primaryColors;
    } else if (disabled) {
      return disabledColors;
    }
    return secondaryColors;
  }, [disabled, disabledColors, primaryColors, secondaryColors, type]);

  const isPrimary = type === 'PRIMARY';
  const textColor = isPrimary
    ? styles.buttonTextPrimary
    : disabled
    ? styles.buttonTextDisabled
    : type === 'SECONDARY'
    ? styles.buttonTextSecondary
    : styles.buttonTextError;
  const outline = isPrimary
    ? undefined
    : disabled
    ? styles.outlinedDisabled
    : type === 'SECONDARY'
    ? styles.outlined
    : styles.outlinedError;

  return (
    // Dims a little when pressed instead of almost vanishing.
    <Container activeOpacity={0.7} {...rest}>
      <LinearGradient
        useAngle
        angle={isPrimary ? primaryAngle : secondaryAngle}
        colors={backgroundColor}
        locations={isPrimary ? primaryLocation : secondaryLocation}
        style={[styles.linearGradient, outline]}>
        {loading ? (
          <Pulse color={isPrimary ? '#ffffff' : SECONDARY_TEXT} />
        ) : (
          <Text style={[styles.buttonText, textColor]}>{title}</Text>
        )}
      </LinearGradient>
    </Container>
  );
};

export default DefaultButton;
