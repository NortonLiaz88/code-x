import React from 'react';
import {useNavigation} from '@react-navigation/native';

import DefaultButton from '../../components/DefaultButton';
import Logi from '../../components/Logi';
import {
  TEST_LOGIN_AVAILABLE,
  useAuthProvider,
} from '../../modules/Auth/hooks/use-auth';
import {
  BetaTag,
  BetaText,
  ButtonWrapper,
  Greeting,
  GreetingText,
  LogoImageWrapper,
  Middle,
  SubTitle,
  TestLogin,
  TestLoginText,
  Title,
  Wrapper,
} from './styles';
import {t} from '../../i18n';
import {Pulse} from '../../components/Pulse';
import theme from '../../styles/theme';

export default function Onboarding() {
  const {navigate} = useNavigation();
  const {loginAsTestUser, loading} = useAuthProvider();

  return (
    <Wrapper>
      <Middle>
        <Greeting>
          <GreetingText>{t('onboarding.greeting')}</GreetingText>
        </Greeting>
        <LogoImageWrapper>
          <Logi size={170} accessibilityLabel={t('logi.label')} />
        </LogoImageWrapper>
        <Title accessibilityRole="header">{t('onboarding.title')}</Title>
        <SubTitle>{t('onboarding.subtitle')}</SubTitle>
      </Middle>
      <ButtonWrapper>
        <DefaultButton
          title={t('onboarding.start')}
          type={'PRIMARY'}
          onPress={() => navigate('SignUp')}
        />
        <DefaultButton
          title={t('onboarding.haveAccount')}
          type={'SECONDARY'}
          onPress={() => navigate('Login')}
        />
        {/* Only builds with a test account (dev and beta) show this, as a
            small link so it never looks like a real choice. */}
        {TEST_LOGIN_AVAILABLE && (
          <TestLogin
            accessibilityRole="button"
            accessibilityLabel={t('onboarding.testLogin')}
            accessibilityState={{busy: !!loading}}
            disabled={loading}
            onPress={loginAsTestUser}>
            <BetaTag>
              <BetaText>{t('onboarding.beta')}</BetaText>
            </BetaTag>
            {loading ? (
              <Pulse color={theme.colors.muted} announce={false} />
            ) : (
              <TestLoginText>{t('onboarding.testLogin')}</TestLoginText>
            )}
          </TestLogin>
        )}
      </ButtonWrapper>
    </Wrapper>
  );
}
