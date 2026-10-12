import React from 'react';
import {KeyboardAvoidingView} from 'react-native';
import {Controller} from 'react-hook-form';
import {useNavigation} from '@react-navigation/native';

import RegisterHeader from '../../components/RegisterHeader';
import DefaultInput from '../../components/DefaultInput';
import DefaultButton from '../../components/DefaultButton';
import {useAuthProvider} from '../../modules/Auth/hooks/use-auth';
import {Container, Footer, Form, Title} from './styles';
import {useTranslation} from 'react-i18next';

export default function Login() {
  const {goBack, navigate} = useNavigation();
  const {t} = useTranslation();
  const {control, errors, loading, onPressLogin} = useAuthProvider();

  return (
    <KeyboardAvoidingView style={{flex: 1}} behavior="position" enabled>
      <Container>
        <RegisterHeader onGoBack={goBack} />
        <Title>{t('login.title')}</Title>
        <Form>
          <Controller
            control={control}
            name={'email'}
            rules={{required: true}}
            render={({field: props}) => (
              <DefaultInput
                label={t('common.email')}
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
                label={t('common.password')}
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
            title={t('common.continue')}
            type={'PRIMARY'}
            style={{marginBottom: 16}}
            onPress={() => onPressLogin()}
            loading={loading}
          />
          <DefaultButton
            title={t('login.forgotPassword')}
            type={'SECONDARY'}
            onPress={() => navigate('ForgotPassword')}
          />
        </Footer>
      </Container>
    </KeyboardAvoidingView>
  );
}
