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
import {t} from '../../i18n';
// import image  from '../../assets/images/logo/logo.png'

export default function Onboarding() {
  const {navigate} = useNavigation();
  const {loginAsTestUser, loading} = useAuthProvider();

  return (
    <Wrapper>
      <Bubble text={t('onboarding.greeting')} />
      <LogoImageWrapper>
        <Image
          style={{flex: 1, aspectRatio: 1.5, resizeMode: 'contain'}}
          source={require('../../assets/images/logo/logo.png')}
        />
      </LogoImageWrapper>
      <TitleWrapper>
        <Title>{t('onboarding.title')}</Title>
        <SubTitle>{t('onboarding.subtitle')}</SubTitle>
      </TitleWrapper>
      <ButtonWrapper>
        <DefaultButton
          title={t('onboarding.start')}
          type={'PRIMARY'}
          style={{marginBottom: 16}}
          onPress={() => navigate('SignUp')}
        />
        <DefaultButton
          title={t('onboarding.haveAccount')}
          type={'SECONDARY'}
          onPress={() => navigate('Login')}
        />
        {TEST_LOGIN_AVAILABLE && (
          <DefaultButton
            title={t('onboarding.testLogin')}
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
