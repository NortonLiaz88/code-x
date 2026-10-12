import React from 'react';
import {KeyboardAvoidingView} from 'react-native';
import {Controller} from 'react-hook-form';
import {useNavigation} from '@react-navigation/native';

import RegisterHeader from '../../components/RegisterHeader';
import DefaultInput from '../../components/DefaultInput';
import DefaultButton from '../../components/DefaultButton';
import {useAuthProvider} from '../../modules/Auth/hooks/use-auth';
import {Container, Footer, Form, Title} from './styles';

export default function Login() {
  const {goBack, navigate} = useNavigation();
  const {control, errors, loading, onPressLogin} = useAuthProvider();

  return (
    <KeyboardAvoidingView style={{flex: 1}} behavior="position" enabled>
      <Container>
        <RegisterHeader onGoBack={goBack} />
        <Title>Olá, seja bem vindo de volta 👋</Title>
        <Form>
          <Controller
            control={control}
            name={'email'}
            rules={{required: true}}
            render={({field: props}) => (
              <DefaultInput
                label={'Email'}
                value={props.value}
                onChangeText={e => {
                  props.onChange(e);
                }}
                isError={!!errors?.email?.message}
              />
            )}
          />

          <Controller
            control={control}
            name={'password'}
            rules={{required: true}}
            render={({field: props}) => (
              <DefaultInput
                secureTextEntry
                label={'Senha'}
                value={props.value}
                onChangeText={e => {
                  props.onChange(e);
                }}
                isError={false}
              />
            )}
          />
        </Form>
        <Footer>
          <DefaultButton
            title={'Continuar'}
            type={'PRIMARY'}
            style={{marginBottom: 16}}
            onPress={() => onPressLogin()}
            loading={loading}
          />
          <DefaultButton
            title={'Esqueci minha senha'}
            type={'SECONDARY'}
            onPress={() => navigate('ForgotPassword')}
          />
        </Footer>
      </Container>
    </KeyboardAvoidingView>
  );
}
