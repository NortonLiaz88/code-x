import React, {useCallback, useEffect, useRef, useState} from 'react';
import {ScrollView, StyleSheet} from 'react-native';
import {RouteProp, useNavigation, useRoute} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';

import RegisterHeader from '../../components/RegisterHeader';
import DefaultInput from '../../components/DefaultInput';
import DefaultButton from '../../components/DefaultButton';
import {KeyboardRoom} from '../../components/KeyboardRoom';
import {Pulse} from '../../components/Pulse';
import {ScreenTitle} from '../../components/ScreenTitle';
import {BaseFormError} from '../../models/base-form-error';
import {ConnectionError} from '../../models/connection-error';
import {useAuthProvider} from '../../modules/Auth/hooks/use-auth';
import {SocialButtons} from '../../modules/SocialLogin/components/SocialButtons';
import {isProvider, PROVIDER_NAMES} from '../../modules/SocialLogin/providers';
import {
  finishSocialLogin,
  FinishResult,
  linkSocialLogin,
  SocialLoginExpired,
} from '../../modules/SocialLogin/service/social-login-service';
import {StackParamList} from '../../routes/auth.routes';
import theme from '../../styles/theme';
import {announce} from '../../utils/screenReader';
import {showToast} from '../../utils/toast';
import {t} from '../../i18n';
import {Container, Footer, ForgotLink, Form, LinkText} from '../Login/styles';
import {Message} from '../ForgotPassword/styles';

type Existing = Extract<FinishResult, {status: 'account_exists'}>;

type State =
  | {step: 'waiting'}
  | {step: 'stopped'; message: string}
  | {step: 'exists'; account: Existing};

const messageOf = (err: unknown) =>
  err instanceof Error ? err.message : t('common.somethingWrong');

/**
 * Where codex://social-login lands, after the provider's page. It signs in
 * and is gone, goes on to sign-up, or asks for the password of the account
 * that already has the email.
 */
export default function SocialLogin() {
  const {popTo} = useNavigation<NativeStackNavigationProp<StackParamList>>();
  const {params} = useRoute<RouteProp<StackParamList, 'SocialLogin'>>();
  const {signInWithSession} = useAuthProvider();
  const [state, setState] = useState<State>({step: 'waiting'});
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string>();
  const [sending, setSending] = useState(false);
  const code = params?.code;
  const error = params?.error;

  const stop = useCallback((message: string) => {
    setState({step: 'stopped', message});
    announce(message);
  }, []);

  // A code works once, and its effect must run once too.
  const traded = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!code) {
      stop(
        t(
          error === 'cancelled'
            ? 'socialLogin.cancelled'
            : 'socialLogin.failed',
        ),
      );
      return;
    }
    if (traded.current === code) {
      return;
    }
    traded.current = code;
    setState({step: 'waiting'});
    finishSocialLogin(code)
      .then(async result => {
        if (result.status === 'signed_in') {
          await signInWithSession(result);
        } else if (result.status === 'new_account') {
          const {provider, email} = result;
          popTo('SignUp', {social: {provider, email}});
        } else {
          setState({step: 'exists', account: result});
        }
      })
      .catch(err => stop(messageOf(err)));
  }, [code, error, popTo, signInWithSession, stop]);

  const link = async () => {
    if (!password) {
      setPasswordError(t('validation.required'));
      return;
    }
    setSending(true);
    setPasswordError(undefined);
    try {
      await signInWithSession(await linkSocialLogin(password));
    } catch (err) {
      setSending(false);
      if (err instanceof SocialLoginExpired) {
        stop(err.message);
      } else if (err instanceof BaseFormError && err.fields.length) {
        setPasswordError(err.message);
        announce(err.message);
      } else {
        showToast({
          type: 'error',
          title:
            err instanceof ConnectionError
              ? t('common.noConnection')
              : t('login.failedTitle'),
          message: messageOf(err),
        });
      }
    }
  };

  const renderStep = () => {
    if (state.step === 'waiting') {
      return (
        <>
          <ScreenTitle>{t('socialLogin.waiting')}</ScreenTitle>
          <Form>
            <Pulse color={theme.colors.primary} />
          </Form>
        </>
      );
    }
    if (state.step === 'stopped') {
      return (
        <>
          <ScreenTitle>{t('socialLogin.stoppedTitle')}</ScreenTitle>
          <Form>
            <Message>{state.message}</Message>
          </Form>
          <Footer>
            <DefaultButton
              title={t('passwordReset.backToLogin')}
              type={'PRIMARY'}
              onPress={() => popTo('Login')}
            />
          </Footer>
        </>
      );
    }

    const {email, entersWith, provider} = state.account;
    const name = PROVIDER_NAMES[provider];
    if (!entersWith.includes('password')) {
      const others = entersWith.filter(isProvider);
      return (
        <>
          <ScreenTitle>{t('socialLogin.existsTitle')}</ScreenTitle>
          <Form>
            <Message>
              {t('socialLogin.existsOther', {
                email,
                providers: others.map(one => PROVIDER_NAMES[one]).join(', '),
              })}
            </Message>
            <SocialButtons providers={others} />
          </Form>
        </>
      );
    }
    return (
      <>
        <ScreenTitle>{t('socialLogin.existsTitle')}</ScreenTitle>
        <Form>
          <Message>
            {t('socialLogin.existsPassword', {email, provider: name})}
          </Message>
          <DefaultInput
            secureTextEntry
            label={t('common.password')}
            value={password}
            onChangeText={setPassword}
            isError={!!passwordError}
            messageError={passwordError}
          />
          <ForgotLink
            accessibilityRole="link"
            onPress={() => popTo('ForgotPassword')}>
            <LinkText>{t('login.forgotPassword')}</LinkText>
          </ForgotLink>
        </Form>
        <Footer>
          <DefaultButton
            title={t('login.submit')}
            type={'PRIMARY'}
            loading={sending}
            disabled={sending}
            onPress={link}
          />
        </Footer>
      </>
    );
  };

  return (
    <KeyboardRoom>
      <Container>
        <RegisterHeader onGoBack={() => popTo('Login')} />
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled">
          {renderStep()}
        </ScrollView>
      </Container>
    </KeyboardRoom>
  );
}

const styles = StyleSheet.create({scroll: {flexGrow: 1}});
