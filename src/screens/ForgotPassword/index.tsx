import React, {useState} from 'react';
import {ScrollView, StyleSheet} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {Controller, useForm} from 'react-hook-form';
import {yupResolver} from '@hookform/resolvers/yup';
import {showToast} from '../../utils/toast';

import RegisterHeader from '../../components/RegisterHeader';
import DefaultInput from '../../components/DefaultInput';
import DefaultButton from '../../components/DefaultButton';
import {BaseFormError} from '../../models/base-form-error';
import {ConnectionError} from '../../models/connection-error';
import {
  ForgotPasswordForm,
  forgotPasswordSchema,
} from '../../modules/PasswordReset/forms';
import {requestPasswordReset} from '../../modules/PasswordReset/service/password-reset-service';
import {useFirstError} from '../../hooks/useFirstError';
import {KeyboardRoom} from '../../components/KeyboardRoom';
import {ScreenTitle} from '../../components/ScreenTitle';
import {Container, Footer, Form} from '../Login/styles';
import {Message} from './styles';
import {Fade} from '../../components/Fade';
import {DoneMark} from '../../components/DoneMark';
import {useTranslation} from 'react-i18next';
import {announce} from '../../utils/screenReader';
import {StackParamList} from '../../routes/auth.routes';

export default function ForgotPassword() {
  const {goBack, popTo} =
    useNavigation<NativeStackNavigationProp<StackParamList>>();
  const {t} = useTranslation();
  const [sending, setSending] = useState(false);
  // The API's answer, shown once the link is on its way.
  const [sent, setSent] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    setError,
    formState: {errors},
  } = useForm<ForgotPasswordForm>({
    resolver: yupResolver(forgotPasswordSchema),
    mode: 'onTouched',
    shouldFocusError: false,
    defaultValues: {email: ''},
  });

  const {showFirstError, place, scrollProps} = useFirstError(control, errors, [
    {name: 'email', label: t('common.email')},
  ]);

  const onSubmit = async ({email}: ForgotPasswordForm) => {
    setSending(true);
    try {
      const said =
        (await requestPasswordReset(email)) ?? t('passwordReset.sent');
      setSent(said);
      // The form is gone, and the button with the focus is another one.
      announce(`${said} ${t('passwordReset.sentHint')}`);
    } catch (err) {
      if (err instanceof BaseFormError && err.fields.length) {
        err.fields.forEach(({message}) =>
          setError('email', {type: 'server', message}),
        );
        showFirstError();
      } else {
        showToast({
          type: 'error',
          title:
            err instanceof ConnectionError
              ? t('common.noConnection')
              : t('common.error'),
          message:
            err instanceof Error
              ? err.message
              : t('passwordReset.requestFailed'),
        });
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <KeyboardRoom>
      <Container>
        <RegisterHeader onGoBack={goBack} />
        <ScrollView
          {...scrollProps}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled">
          <ScreenTitle>{t('passwordReset.forgotTitle')}</ScreenTitle>
          {sent ? (
            <Fade>
              <Form>
                <DoneMark />
                <Message>{sent}</Message>
                <Message>{t('passwordReset.sentHint')}</Message>
              </Form>
            </Fade>
          ) : (
            <Form>
              <Message>{t('passwordReset.forgotIntro')}</Message>
              <Controller
                control={control}
                name={'email'}
                render={({field}) => (
                  <DefaultInput
                    label={t('common.email')}
                    keyboardType="email-address"
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    place={place('email')}
                    isError={!!errors.email?.message}
                    messageError={errors.email?.message}
                  />
                )}
              />
            </Form>
          )}
          <Footer>
            {sent ? (
              <DefaultButton
                title={t('passwordReset.backToLogin')}
                type={'PRIMARY'}
                onPress={() => popTo('Login')}
              />
            ) : (
              <DefaultButton
                title={t('passwordReset.sendLink')}
                type={'PRIMARY'}
                loading={sending}
                disabled={sending}
                onPress={() => handleSubmit(onSubmit, () => showFirstError())()}
              />
            )}
          </Footer>
        </ScrollView>
      </Container>
    </KeyboardRoom>
  );
}

const styles = StyleSheet.create({scroll: {flexGrow: 1}});
