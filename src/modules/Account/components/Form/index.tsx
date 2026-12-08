/* eslint-disable react-native/no-inline-styles */
import React from 'react';
import {Footer, Form, FormSectionTitle, FormWrapper, Hint} from './styles';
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

  // Stays on the screen when something needs fixing.
  const handleSend = async () => {
    if (await handleEditAccount()) {
      goBack();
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
              onBlur={props.onBlur}
              isError={!!errors?.username?.message}
              messageError={errors?.username?.message}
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
              onBlur={props.onBlur}
              keyboardType="email-address"
              isError={!!errors?.email?.message}
              messageError={errors?.email?.message}
            />
          )}
        />

        <FormSectionTitle>{t('account.changePassword')}</FormSectionTitle>
        <Hint>{t('account.changePasswordHint')}</Hint>

        <Controller
          control={control}
          name={'currentPassword'}
          render={({field: props}) => (
            <DefaultInput
              secureTextEntry
              label={t('account.currentPassword')}
              value={props.value}
              onChangeText={props.onChange}
              onBlur={props.onBlur}
              isError={!!errors?.currentPassword?.message}
              messageError={errors?.currentPassword?.message}
            />
          )}
        />

        <Controller
          control={control}
          name={'newPassword'}
          render={({field: props}) => (
            <DefaultInput
              secureTextEntry
              label={t('account.newPassword')}
              value={props.value}
              onChangeText={props.onChange}
              onBlur={props.onBlur}
              isError={!!errors?.newPassword?.message}
              messageError={errors?.newPassword?.message}
            />
          )}
        />

        <Controller
          control={control}
          name={'passwordConfirmation'}
          render={({field: props}) => (
            <DefaultInput
              secureTextEntry
              label={t('account.confirmPassword')}
              value={props.value}
              onChangeText={props.onChange}
              onBlur={props.onBlur}
              isError={!!errors?.passwordConfirmation?.message}
              messageError={errors?.passwordConfirmation?.message}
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
