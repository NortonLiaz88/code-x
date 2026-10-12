import React, {useState} from 'react';
import {KeyboardAvoidingView, Platform, StyleSheet} from 'react-native';
import {RouteProp, useNavigation, useRoute} from '@react-navigation/native';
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
  EXPIRED_LINK_MESSAGE,
  ExpiredResetLink,
  resetPassword,
} from '../../modules/PasswordReset/service/password-reset-service';
import {Container, Footer, Form, Title} from '../Login/styles';
import {Message} from '../ForgotPassword/styles';

const FIELDS: {name: keyof ResetPasswordForm; label: string}[] = [
  {name: 'password', label: 'Nova senha'},
  {name: 'confirmation', label: 'Repita a nova senha'},
];

export default function ResetPassword() {
  const {navigate} = useNavigation();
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
        text1: 'Senha alterada',
        text2: 'Entre com a nova senha.',
        autoHide: true,
      });
      navigate('Login');
    } catch (err) {
      if (err instanceof ExpiredResetLink) {
        setExpired(true);
      } else if (err instanceof BaseFormError && err.fields.length) {
        setError('password', {type: 'server', message: err.message});
      } else {
        Toast.show({
          type: 'customError',
          visibilityTime: 3500,
          text1: err instanceof ConnectionError ? 'Sem conexão' : 'Erro',
          text2:
            err instanceof Error
              ? err.message
              : 'Não foi possível alterar a senha.',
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
        <RegisterHeader onGoBack={() => navigate('Login')} />
        <Title>{expired ? 'Link expirado' : 'Crie uma nova senha'}</Title>
        <Form>
          {expired ? (
            <>
              <Message>{EXPIRED_LINK_MESSAGE}</Message>
              <Message>
                Cada link vale por 30 minutos e funciona uma vez só.
              </Message>
            </>
          ) : (
            <>
              <Message>Use pelo menos 6 caracteres e um número.</Message>
              {FIELDS.map(input => (
                <Controller
                  key={input.name}
                  control={control}
                  name={input.name}
                  render={({field}) => (
                    <DefaultInput
                      label={input.label}
                      secureTextEntry
                      value={field.value}
                      onChangeText={field.onChange}
                      onBlur={field.onBlur}
                      isError={!!errors[input.name]?.message}
                      messageError={errors[input.name]?.message}
                      style={styles.input}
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
              title={'Pedir um novo link'}
              type={'PRIMARY'}
              onPress={() => navigate('ForgotPassword')}
            />
          ) : (
            <DefaultButton
              title={'Salvar nova senha'}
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

const styles = StyleSheet.create({
  flex: {flex: 1},
  input: {backgroundColor: '#fff', height: 62, marginBottom: 16},
});
