import React, {useState} from 'react';
import {KeyboardAvoidingView, Platform, StyleSheet} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {Controller, useForm} from 'react-hook-form';
import {yupResolver} from '@hookform/resolvers/yup';
import Toast from 'react-native-toast-message';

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
import {Container, Footer, Form, Title} from '../Login/styles';
import {Message} from './styles';

export default function ForgotPassword() {
  const {goBack, navigate} = useNavigation();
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
    defaultValues: {email: ''},
  });

  const onSubmit = async ({email}: ForgotPasswordForm) => {
    setSending(true);
    try {
      setSent(
        (await requestPasswordReset(email)) ??
          'Se este email tiver uma conta, enviamos um link para redefinir a senha.',
      );
    } catch (err) {
      if (err instanceof BaseFormError && err.fields.length) {
        err.fields.forEach(({message}) =>
          setError('email', {type: 'server', message}),
        );
      } else {
        Toast.show({
          type: 'customError',
          visibilityTime: 3500,
          text1: err instanceof ConnectionError ? 'Sem conexão' : 'Erro',
          text2:
            err instanceof Error
              ? err.message
              : 'Não foi possível pedir o link.',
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
        <RegisterHeader onGoBack={goBack} />
        <Title>Esqueceu a senha?</Title>
        {sent ? (
          <Form>
            <Message>{sent}</Message>
            <Message>
              Abra o link do email neste celular para criar uma nova senha. O
              link vale por 30 minutos.
            </Message>
          </Form>
        ) : (
          <Form>
            <Message>
              Digite o email da sua conta. Vamos enviar um link para você criar
              uma nova senha.
            </Message>
            <Controller
              control={control}
              name={'email'}
              render={({field}) => (
                <DefaultInput
                  label={'Email'}
                  keyboardType="email-address"
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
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
              title={'Voltar para o login'}
              type={'PRIMARY'}
              onPress={() => navigate('Login')}
            />
          ) : (
            <DefaultButton
              title={'Enviar link'}
              type={'PRIMARY'}
              loading={sending}
              disabled={sending}
              onPress={handleSubmit(onSubmit)}
            />
          )}
        </Footer>
      </Container>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({flex: {flex: 1}});
