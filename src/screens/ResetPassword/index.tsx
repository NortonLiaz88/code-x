import React, {useState} from 'react';
import {KeyboardAvoidingView, Platform, StyleSheet} from 'react-native';
import {RouteProp, useNavigation, useRoute} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {Controller, useForm} from 'react-hook-form';
import {yupResolver} from '@hookform/resolvers/yup';
import Toast from 'react-native-toast-message';

import RegisterHeader from '../../components/RegisterHeader';
import DefaultInput from '../../components/DefaultInput';
import DefaultButton from '../../components/DefaultButton';
import {BaseFormError} from '../../models/base-form-error';
import {ConnectionError} from '../../models/connection-error';
import {StackParamList} from '../../routes/auth.routes';
import {
  ResetPasswordForm,
  resetPasswordSchema,
} from '../../modules/PasswordReset/forms';
import {
  ExpiredResetLink,
  resetPassword,
} from '../../modules/PasswordReset/service/password-reset-service';
import {Container, Footer, Form, Title} from '../Login/styles';
import {Message} from '../ForgotPassword/styles';
import {useTranslation} from 'react-i18next';

const FIELDS = [
  {name: 'password', label: 'passwordReset.newPassword'},
  {name: 'confirmation', label: 'passwordReset.repeatPassword'},
] as const;

export default function ResetPassword() {
  const {popTo} = useNavigation<NativeStackNavigationProp<StackParamList>>();
  const {t} = useTranslation();
  const {params} = useRoute<RouteProp<StackParamList, 'ResetPassword'>>();
  const token = params?.token;
  const [sending, setSending] = useState(false);
  const [expired, setExpired] = useState(!token);

  const {
    control,
    handleSubmit,
    setError,
    formState: {errors},
  } = useForm<ResetPasswordForm>({
    resolver: yupResolver(resetPasswordSchema),
    mode: 'onTouched',
    defaultValues: {password: '', confirmation: ''},
  });

  const onSubmit = async ({password}: ResetPasswordForm) => {
    if (!token) {
      setExpired(true);
      return;
    }
    setSending(true);
    try {
      await resetPassword(token, password);
      Toast.show({
        type: 'customSuccess',
        visibilityTime: 3500,
        text1: t('passwordReset.saved'),
        text2: t('passwordReset.savedHint'),
        autoHide: true,
      });
      popTo('Login');
    } catch (err) {
      if (err instanceof ExpiredResetLink) {
        setExpired(true);
      } else if (err instanceof BaseFormError && err.fields.length) {
        setError('password', {type: 'server', message: err.message});
      } else {
        Toast.show({
          type: 'customError',
          visibilityTime: 3500,
          text1:
            err instanceof ConnectionError
              ? t('common.noConnection')
              : t('common.error'),
          text2:
            err instanceof Error ? err.message : t('passwordReset.saveFailed'),
          autoHide: true,
        });
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Container>
        <RegisterHeader onGoBack={() => popTo('Login')} />
        <Title>
          {expired
            ? t('passwordReset.expiredTitle')
            : t('passwordReset.newTitle')}
        </Title>
        <Form>
          {expired ? (
            <>
              <Message>{t('passwordReset.expired')}</Message>
              <Message>{t('passwordReset.expiredHint')}</Message>
            </>
          ) : (
            <>
              {FIELDS.map(input => (
                <Controller
                  key={input.name}
                  control={control}
                  name={input.name}
                  render={({field}) => (
                    <DefaultInput
                      label={t(input.label)}
                      hint={
                        input.name === 'password'
                          ? t('common.passwordRule')
                          : undefined
                      }
                      secureTextEntry
                      value={field.value}
                      onChangeText={field.onChange}
                      onBlur={field.onBlur}
                      isError={!!errors[input.name]?.message}
                      messageError={errors[input.name]?.message}
                    />
                  )}
                />
              ))}
            </>
          )}
        </Form>
        <Footer>
          {expired ? (
            <DefaultButton
              title={t('passwordReset.requestNew')}
              type={'PRIMARY'}
              onPress={() => popTo('ForgotPassword')}
            />
          ) : (
            <DefaultButton
              title={t('passwordReset.save')}
              type={'PRIMARY'}
              loading={sending}
              disabled={sending}
              onPress={() => handleSubmit(onSubmit)()}
            />
          )}
        </Footer>
      </Container>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {flex: 1},
});
