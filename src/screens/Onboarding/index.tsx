/* eslint-disable react-native/no-inline-styles */
import React from 'react';
import {useNavigation} from '@react-navigation/native';
import Bubble from '../../components/Bubble';
import Logo from '../../assets/vectors/logo.svg';
import DefaultButton from '../../components/DefaultButton';
import {ButtonWrapper, SubTitle, Title, TitleWrapper, Wrapper} from './styles';

export default function Onboarding() {
  const {navigate} = useNavigation();

  return (
    <Wrapper>
      <Bubble text="Olá! Me chamo X! " />
      <Logo width={286} height={286} />
      <TitleWrapper>
        <Title>CodeX</Title>
        <SubTitle>Aprenda a programar, no seu ritmo e aonde quiser.</SubTitle>
      </TitleWrapper>
      <ButtonWrapper>
        <DefaultButton
          title={'Começar'}
          type={'PRIMARY'}
          style={{marginBottom: 16}}
          onPress={() => navigate('Profile')}
        />
        <DefaultButton title={'Já tenho uma conta'} type={'SECONDARY'} />
      </ButtonWrapper>
    </Wrapper>
  );
}
