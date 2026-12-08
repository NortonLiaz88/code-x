/* eslint-disable react-native/no-inline-styles */
import React from 'react';
import {
  Footer,
  Form,
  FormSectionTitle,
  FormWrapper,
  Hint,
  SwitchHint,
  SwitchLabel,
  SwitchRow,
  SwitchText,
} from './styles';
import {Controller} from 'react-hook-form';
import DefaultButton from '../../../../components/DefaultButton';
import DefaultInput from '../../../../components/DefaultInput';
import {useAccount} from '../../hooks/account';
import {Switch} from 'react-native-paper';
import {useNavigation} from '@react-navigation/native';
import {t} from '../../../../i18n';
import theme from '../../../../styles/theme';
import {AccountSwitch} from '../../service/account-service';

// Each switch saves as soon as it is tapped; the hint says what it changes.
const SWITCHES = [
  {
    name: 'soundEffects',
    label: 'account.soundEffects',
    hint: 'account.soundEffectsHint',
  },
  {
    name: 'hapticFeedback',
    label: 'account.haptics',
    hint: 'account.hapticsHint',
  },
  {
    name: 'animations',
    label: 'account.animations',
    hint: 'account.animationsHint',
  },
] as const satisfies readonly {
  name: AccountSwitch;
  label: string;
  hint: string;
}[];

export const AccountForm: React.FC = () => {
  const {control, errors, isValid, loading, handleEditAccount, toggleSwitch} =
    useAccount();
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
              hint={t('common.passwordRule')}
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

        {SWITCHES.map(({name, label, hint}) => (
          <Controller
            key={name}
            control={control}
            name={name}
            render={({field: props}) => (
              <SwitchRow>
                <SwitchText>
                  <SwitchLabel>{t(label)}</SwitchLabel>
                  <SwitchHint>{t(hint)}</SwitchHint>
                </SwitchText>
                <Switch
                  value={props.value}
                  color={theme.colors.primary}
                  accessibilityLabel={t(label)}
                  accessibilityHint={t(hint)}
                  onValueChange={value => toggleSwitch(name, value)}
                />
              </SwitchRow>
            )}
          />
        ))}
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
