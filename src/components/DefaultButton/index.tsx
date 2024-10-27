import React from 'react';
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
  type: 'PRIMARY' | 'SECONDARY';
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
});

const DefaultButton: React.FC<Props> = ({
  title,
  type,
  loading,
  ...rest
}: Props) => {
  const primaryColors = ['#60B761', '#60B761'];
  const secondaryColors = ['#EDFFF3', '#EDFFF3'];

  const primaryLocation = [0.2, 0.5];
  const secondaryLocation = [0.1, 0.8];

  const primaryAngle = 98;
  const secondaryAngle = 101;

  return (
    <Container {...rest}>
      <LinearGradient
        useAngle
        angle={type === 'PRIMARY' ? primaryAngle : secondaryAngle}
        colors={type === 'PRIMARY' ? primaryColors : secondaryColors}
        locations={type === 'PRIMARY' ? primaryLocation : secondaryLocation}
        style={styles.linearGradient}>
        {loading ? (
          <ActivityIndicator size="large" color="#ffffff" />
        ) : (
          <Text
            style={
              type === 'PRIMARY'
                ? styles.buttonTextPrimary
                : styles.buttonTextSecondary
            }>
            {title}
          </Text>
        )}
      </LinearGradient>
    </Container>
  );
};

export default DefaultButton;
