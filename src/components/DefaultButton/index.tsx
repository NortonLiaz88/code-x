/* eslint-disable react-hooks/exhaustive-deps */
import React, {useMemo} from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacityProps,
  ActivityIndicator,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {Container} from './styles';

interface Props extends TouchableOpacityProps {
  title: string;
  type: 'PRIMARY' | 'SECONDARY' | 'ERROR' | 'SUCCESS';
  loading?: boolean;
}

const styles = StyleSheet.create({
  linearGradient: {
    flex: 1,
    borderRadius: 56,
    justifyContent: 'center',
  },
  buttonTextPrimary: {
    fontSize: 16,
    textAlign: 'center',
    color: '#ffffff',
    backgroundColor: 'transparent',
    textAlignVertical: 'center',
  },
  buttonTextSecondary: {
    fontSize: 16,
    textAlign: 'center',
    color: '#60B761',
    backgroundColor: 'transparent',
    textAlignVertical: 'center',
  },
  buttonTextError: {
    fontSize: 16,
    textAlign: 'center',
    color: '#0e0e0e',
    backgroundColor: 'transparent',
    textAlignVertical: 'center',
  },
});

const DefaultButton: React.FC<Props> = ({
  title,
  type,
  loading,
  disabled,
  ...rest
}: Props) => {
  const primaryColors = ['#60B761', '#60B761'];
  const secondaryColors = ['#EDFFF3', '#EDFFF3'];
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

  return (
    <Container {...rest}>
      <LinearGradient
        useAngle
        angle={type === 'PRIMARY' ? primaryAngle : secondaryAngle}
        colors={backgroundColor}
        locations={type === 'PRIMARY' ? primaryLocation : secondaryLocation}
        style={styles.linearGradient}>
        {loading ? (
          <ActivityIndicator size="large" color="#ffffff" />
        ) : (
          <Text
            style={
              type === 'PRIMARY'
                ? styles.buttonTextPrimary
                : type === 'SECONDARY'
                ? styles.buttonTextSecondary
                : type === 'ERROR'
                ? styles.buttonTextError
                : styles.buttonTextError
            }>
            {title}
          </Text>
        )}
      </LinearGradient>
    </Container>
  );
};

export default DefaultButton;
