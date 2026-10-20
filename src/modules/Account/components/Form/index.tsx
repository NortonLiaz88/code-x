/* eslint-disable react-native/no-inline-styles */
import React from 'react';
import {Footer, Form, FormSectionTitle, FormWrapper} from './styles';
import {Controller} from 'react-hook-form';
import DefaultButton from '../../../../components/DefaultButton';
import DefaultInput from '../../../../components/DefaultInput';
import {useAccount} from '../../hooks/account';
import {InlineWrapper} from '../../../Schedule/pages/EditScheduleForm/styles';
import {Switch} from 'react-native-paper';
import {useNavigation} from '@react-navigation/native';
import {t} from '../../../../i18n';

export const AccountForm: React.FC = () => {
  const {control, errors, isValid, loading, handleEditAccount} = useAccount();
  const {goBack} = useNavigation();

  const handleSend = async () => {
    try {
      await handleEditAccount();
      goBack();
    } catch (error) {
      console.log('error', error);
    }
  };

  return (
    <FormWrapper>
      <Form>
        <FormSectionTitle>{t('account.personalData')}</FormSectionTitle>

        <Controller
          control={control}
          name={'username'}
          rules={{required: true}}
          render={({field: props}) => (
            <DefaultInput
              label={t('account.username')}
              icon="user"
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
              label={t('common.email')}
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
              label={t('common.password')}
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
              label={t('account.confirmPassword')}
              onChangeText={e => {
                props.onChange(e);
              }}
              value={props.value}
              isError={false}
            />
          )}
        />
        <FormSectionTitle>{t('account.accessibility')}</FormSectionTitle>

        <InlineWrapper>
          <FormSectionTitle>{t('account.soundEffects')}</FormSectionTitle>
          <Controller
            control={control}
            name={'soundEffects'}
            rules={{required: true}}
            render={({field: props}) => (
              <Switch value={props.value} onValueChange={props.onChange} />
            )}
          />
        </InlineWrapper>

        <InlineWrapper>
          <FormSectionTitle>{t('account.haptics')}</FormSectionTitle>
          <Controller
            control={control}
            name={'hapticFeedback'}
            rules={{required: true}}
            render={({field: props}) => (
              <Switch value={props.value} onValueChange={props.onChange} />
            )}
          />
        </InlineWrapper>

        <InlineWrapper>
          <FormSectionTitle>{t('account.animations')}</FormSectionTitle>
          <Controller
            control={control}
            name={'animations'}
            rules={{required: true}}
            render={({field: props}) => (
              <Switch value={props.value} onValueChange={props.onChange} />
            )}
          />
        </InlineWrapper>
      </Form>
      <Footer>
        <DefaultButton
          onPress={() => handleSend()}
          title={t('common.continue')}
          type={'PRIMARY'}
          loading={loading}
          disabled={!isValid || loading}
          style={{marginBottom: 16}}
        />
      </Footer>
    </FormWrapper>
  );
};
