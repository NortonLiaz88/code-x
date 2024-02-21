import React from 'react';
import {KeyboardAvoidingView} from 'react-native';
import {useNavigation} from '@react-navigation/native';

import RegisterHeader from '../../components/RegisterHeader';
import DefaultInput from '../../components/DefaultInput';
import DefaultButton from '../../components/DefaultButton';
import {Container, Footer, Form, Title} from './styles';
import {Controller} from 'react-hook-form';
import {useProfile} from '../../modules/Profile/hooks/use-profile';

export default function Register() {
  const {goBack} = useNavigation();
  const {control, errors, onRegister} = useProfile();

  const handleRegister = async () => {
    try {
      const response = await onRegister();
      console.log('RESPONSE', response);
    } catch (err) {
      console.log('Err', err);
    }
  };

  return (
    <KeyboardAvoidingView style={{flex: 1}} behavior="position" enabled>
      <Container>
        <RegisterHeader onGoBack={goBack} />
        <Title>Registro de usuário 👋</Title>
        <Form>
          <Controller
            control={control}
            name={'username'}
            rules={{required: true}}
            render={({field: props}) => (
              <DefaultInput
                label={'Username'}
                value={props.value}
                onChangeText={e => {
                  props.onChange(e);
                }}
                isError={!!errors?.username?.message}
              />
            )}
          />

          <Controller
            control={control}
            name={'email'}
            rules={{required: true}}
            render={({field: props}) => (
              <DefaultInput
                label={'Email'}
                onChangeText={e => {
                  props.onChange(e);
                }}
                value={props.value}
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

          <Controller
            control={control}
            name={'passwordConfirmation'}
            rules={{required: true}}
            render={({field: props}) => (
              <DefaultInput
                secureTextEntry
                label={'Confirmar Senha'}
                onChangeText={e => {
                  props.onChange(e);
                }}
                value={props.value}
                isError={false}
              />
            )}
          />
        </Form>
        <Footer>
          <DefaultButton
            onPress={() => handleRegister()}
            title={'Continuar'}
            type={'PRIMARY'}
            style={{marginBottom: 16}}
          />
        </Footer>
      </Container>
    </KeyboardAvoidingView>
  );
}
