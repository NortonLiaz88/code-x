import React from 'react';
import {KeyboardAvoidingView, ScrollView, StyleSheet} from 'react-native';
import {Controller} from 'react-hook-form';
import {useNavigation} from '@react-navigation/native';

import RegisterHeader from '../../components/RegisterHeader';
import DefaultInput from '../../components/DefaultInput';
import DefaultButton from '../../components/DefaultButton';
import Logi from '../../components/Logi';
import {useAuthProvider} from '../../modules/Auth/hooks/use-auth';
import {
  Container,
  Footer,
  ForgotLink,
  Form,
  Intro,
  LinkText,
  SignUpRow,
  SignUpText,
  Subtitle,
  Title,
} from './styles';
import {useTranslation} from 'react-i18next';

export default function Login() {
  const {goBack, navigate} = useNavigation();
  const {t} = useTranslation();
  const {control, errors, loading, onPressLogin} = useAuthProvider();

  return (
    <KeyboardAvoidingView style={styles.fill} behavior="padding">
      <Container>
        <RegisterHeader onGoBack={goBack} />
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled">
          <Intro>
            {/* Decoration: the heading says what this screen is. */}
            <Logi size={72} expression="glad" />
          </Intro>
          <Title accessibilityRole="header">{t('login.title')}</Title>
          <Intro>
            <Subtitle>{t('login.subtitle')}</Subtitle>
          </Intro>
          <Form>
            <Controller
              control={control}
              name={'email'}
              rules={{required: true}}
              render={({field: props}) => (
                <DefaultInput
                  label={t('common.email')}
                  value={props.value}
                  onChangeText={props.onChange}
                  keyboardType="email-address"
                  isError={!!errors?.email?.message}
                  messageError={errors?.email?.message}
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
                  onChangeText={props.onChange}
                  isError={!!errors?.password?.message}
                  messageError={errors?.password?.message}
                />
              )}
            />
            <ForgotLink
              accessibilityRole="link"
              onPress={() => navigate('ForgotPassword')}>
              <LinkText>{t('login.forgotPassword')}</LinkText>
            </ForgotLink>
          </Form>
          <Footer>
            <DefaultButton
              title={t('login.submit')}
              type={'PRIMARY'}
              onPress={() => onPressLogin()}
              loading={loading}
              disabled={loading}
            />
            <SignUpRow>
              <SignUpText>{t('login.noAccount')}</SignUpText>
              <ForgotLink
                accessibilityRole="link"
                style={styles.inline}
                onPress={() => navigate('SignUp')}>
                <LinkText>{t('login.createAccount')}</LinkText>
              </ForgotLink>
            </SignUpRow>
          </Footer>
        </ScrollView>
      </Container>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: {flex: 1},
  scroll: {flexGrow: 1},
  inline: {alignSelf: 'center', marginTop: 0},
});
