/* eslint-disable react-native/no-inline-styles */
import React from 'react';
import {useNavigation} from '@react-navigation/native';
import Bubble from '../../components/Bubble';
import DefaultButton from '../../components/DefaultButton';
import {
  TEST_LOGIN_AVAILABLE,
  useAuthProvider,
} from '../../modules/Auth/hooks/use-auth';
import {
  ButtonWrapper,
  LogoImageWrapper,
  SubTitle,
  Title,
  TitleWrapper,
  Wrapper,
} from './styles';
import {Image} from 'react-native';
// import image  from '../../assets/images/logo/logo.png'

export default function Onboarding() {
  const {navigate} = useNavigation();
  const {loginAsTestUser, loading} = useAuthProvider();

  return (
    <Wrapper>
      <Bubble text="Olá! Me chamo X! " />
      <LogoImageWrapper>
        <Image
          style={{flex: 1, aspectRatio: 1.5, resizeMode: 'contain'}}
          source={require('../../assets/images/logo/logo.png')}
        />
      </LogoImageWrapper>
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
        <DefaultButton
          title={'Já tenho uma conta'}
          type={'SECONDARY'}
          onPress={() => navigate('Login')}
        />
        {TEST_LOGIN_AVAILABLE && (
          <DefaultButton
            title={'Entrar como aluno de teste'}
            type={'SECONDARY'}
            style={{marginTop: 16}}
            loading={loading}
            onPress={loginAsTestUser}
          />
        )}
      </ButtonWrapper>
    </Wrapper>
  );
}
