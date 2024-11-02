import React from 'react';
import {LogoImageWrapper, Title, Wrapper} from './styles';
import {Image} from 'react-native';

export const Header: React.FC = () => {
  return (
    <Wrapper>
      <Title>Lição completa</Title>
      <LogoImageWrapper>
        <Image
          style={{flex: 1, aspectRatio: 1.5, resizeMode: 'contain'}}
          source={require('../../../../assets/images/logo/logo.png')}
        />
      </LogoImageWrapper>
    </Wrapper>
  );
};
