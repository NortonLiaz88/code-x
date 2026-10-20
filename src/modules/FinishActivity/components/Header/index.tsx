import React from 'react';
import {LogoImageWrapper, Title, Wrapper} from './styles';
import {Image, StyleSheet} from 'react-native';

export const Header: React.FC = () => {
  return (
    <Wrapper>
      <Title>Lição completa</Title>
      <LogoImageWrapper>
        <Image
          style={styles.logo}
          source={require('../../../../assets/images/logo/logo.png')}
        />
      </LogoImageWrapper>
    </Wrapper>
  );
};

const styles = StyleSheet.create({
  logo: {
    flex: 1,
    aspectRatio: 1.5,
    resizeMode: 'contain',
  },
});
