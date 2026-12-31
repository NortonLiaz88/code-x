import React, {useState} from 'react';
import {ScrollView, StyleSheet} from 'react-native';
import {RouteProp, useNavigation, useRoute} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {Controller, useForm} from 'react-hook-form';
import {yupResolver} from '@hookform/resolvers/yup';
import {showToast} from '../../utils/toast';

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
import {useFirstError} from '../../hooks/useFirstError';
import {KeyboardRoom} from '../../components/KeyboardRoom';
import {ScreenTitle} from '../../components/ScreenTitle';
import {Container, Footer, Form} from '../Login/styles';
import {Message} from '../ForgotPassword/styles';
import {useTranslation} from 'react-i18next';
import {announce} from '../../utils/screenReader';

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
    shouldFocusError: false,
    defaultValues: {password: '', confirmation: ''},
  });

  const {showFirstError, place, scrollProps} = useFirstError(
    control,
    errors,
    FIELDS.map(({name, label}) => ({name, label: t(label)})),
  );

  const onSubmit = async ({password}: ResetPasswordForm) => {
    if (!token) {
      setExpired(true);
      return;
    }
    setSending(true);
    try {
      await resetPassword(token, password);
      showToast({
        type: 'success',
        title: t('passwordReset.saved'),
        message: t('passwordReset.savedHint'),
      });
      popTo('Login');
    } catch (err) {
      if (err instanceof ExpiredResetLink) {
        setExpired(true);
        announce(t('passwordReset.expired'));
      } else if (err instanceof BaseFormError && err.fields.length) {
        setError('password', {type: 'server', message: err.message});
        showFirstError();
      } else {
        showToast({
          type: 'error',
          title:
            err instanceof ConnectionError
              ? t('common.noConnection')
              : t('common.error'),
          message:
            err instanceof Error ? err.message : t('passwordReset.saveFailed'),
        });
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <KeyboardRoom>
      <Container>
        <RegisterHeader onGoBack={() => popTo('Login')} />
        <ScrollView
          {...scrollProps}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled">
          <ScreenTitle>
            {expired
              ? t('passwordReset.expiredTitle')
              : t('passwordReset.newTitle')}
          </ScreenTitle>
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
                        place={place(input.name)}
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
                onPress={() => handleSubmit(onSubmit, () => showFirstError())()}
              />
            )}
          </Footer>
        </ScrollView>
      </Container>
    </KeyboardRoom>
  );
}

const styles = StyleSheet.create({
  scroll: {flexGrow: 1},
});
