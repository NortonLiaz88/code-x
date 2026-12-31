import React from 'react';
import {Controller, useWatch} from 'react-hook-form';
import {useNavigation} from '@react-navigation/native';
import {AccessibilityInfo, StyleSheet} from 'react-native';

import {Card, Footer, FormWrapper, SectionTitle, Section} from './styles';
import DefaultButton from '../../../../components/DefaultButton';
import DefaultInput from '../../../../components/DefaultInput';
import {ListGroup, ListRow, SwitchRow} from '../../../../components/List';
import {useFirstError} from '../../../../hooks/useFirstError';
import {useAccount} from '../../hooks/account';
import {t} from '../../../../i18n';
import {showToast} from '../../../../utils/toast';
import {AccountSwitch} from '../../service/account-service';
import {
  hasFirebase,
  MonitoringSwitch,
  setSwitch,
  useSwitches,
} from '../../../../services/monitoring';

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

// What may leave the phone. Each is off until the student turns it on,
// and the hint says what is sent and what never is.
const MONITORING_SWITCHES = [
  {
    name: 'crashReports',
    label: 'monitoring.crashReports',
    hint: 'monitoring.crashReportsHint',
  },
  {
    name: 'usageData',
    label: 'monitoring.usageData',
    hint: 'monitoring.usageDataHint',
  },
  {
    name: 'notifications',
    label: 'monitoring.notifications',
    hint: 'monitoring.notificationsHint',
  },
] as const satisfies readonly {
  name: MonitoringSwitch;
  label: string;
  hint: string;
}[];

/**
 * Crash reports, usage data and notices: only in a build with Firebase
 * (docs/firebase.md). They are saved on this phone, not with the profile.
 */
const MonitoringSwitches: React.FC = () => {
  const switches = useSwitches();
  // Android refused the notification permission: how to allow it later.
  const [refused, setRefused] = React.useState(false);

  if (!hasFirebase()) {
    return null;
  }

  const toggle = async (name: MonitoringSwitch, value: boolean) => {
    if (name === 'notifications') {
      setRefused(false);
    }
    const result = await setSwitch(name, value);
    if (result === 'refused') {
      setRefused(true);
      AccessibilityInfo.announceForAccessibility(
        t('monitoring.notificationsRefused'),
      );
    } else if (result === 'failed') {
      showToast({
        type: 'error',
        title: t('common.error'),
        message: t('monitoring.switchFailed'),
      });
    }
  };

  return (
    <ListGroup
      title={t('monitoring.title')}
      footnote={t(
        refused ? 'monitoring.notificationsRefused' : 'monitoring.footnote',
      )}>
      {MONITORING_SWITCHES.map(({name, label, hint}) => (
        <SwitchRow
          key={name}
          label={t(label)}
          hint={t(hint)}
          value={switches[name]}
          onValueChange={value => toggle(name, value)}
          testID={`switch-${name}`}
        />
      ))}
    </ListGroup>
  );
};

/**
 * Configurações: the accessibility switches first, so they are reachable
 * without scrolling and save on tap; then the account details, which save
 * with their own button; then a way to change the password.
 */
export const AccountForm: React.FC = () => {
  const {control, errors, isValid, loading, handleEditAccount, toggleSwitch} =
    useAccount();
  const {goBack, navigate} = useNavigation();
  const {showFirstError, place, scrollProps} = useFirstError(control, errors, [
    {name: 'username', label: t('account.username')},
    {name: 'email', label: t('common.email')},
  ]);

  // Stays on the screen when something needs fixing.
  const handleSend = async () => {
    if (await handleEditAccount()) {
      goBack();
    } else {
      // Nothing to show when the toast said why.
      showFirstError();
    }
  };

  return (
    <FormWrapper
      {...scrollProps}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled">
      <ListGroup
        title={t('account.accessibility')}
        footnote={t('account.switchesSaveOnTap')}>
        {SWITCHES.map(({name, label, hint}) => (
          <Controller
            key={name}
            control={control}
            name={name}
            render={({field: props}) => (
              <SwitchRow
                label={t(label)}
                hint={t(hint)}
                value={!!props.value}
                onValueChange={value => toggleSwitch(name, value)}
                testID={`switch-${name}`}
              />
            )}
          />
        ))}
      </ListGroup>

      <MonitoringSwitches />

      <Section>
        <SectionTitle accessibilityRole="header">
          {t('account.personalData')}
        </SectionTitle>
        <Card>
          <Controller
            control={control}
            name={'username'}
            render={({field: props}) => (
              <DefaultInput
                label={t('account.username')}
                value={props.value}
                onChangeText={props.onChange}
                onBlur={props.onBlur}
                place={place('username')}
                isError={!!errors?.username?.message}
                messageError={errors?.username?.message}
              />
            )}
          />
          <Controller
            control={control}
            name={'email'}
            render={({field: props}) => (
              <DefaultInput
                label={t('common.email')}
                value={props.value}
                onChangeText={props.onChange}
                onBlur={props.onBlur}
                place={place('email')}
                keyboardType="email-address"
                isError={!!errors?.email?.message}
                messageError={errors?.email?.message}
              />
            )}
          />
        </Card>
      </Section>

      <ListGroup>
        <ListRow
          label={t('account.changePassword')}
          onPress={() => navigate('AccountPassword')}
        />
      </ListGroup>

      <Footer>
        <DefaultButton
          onPress={() => handleSend()}
          title={t('account.saveChanges')}
          type={'PRIMARY'}
          loading={loading}
          disabled={!isValid || loading}
        />
      </Footer>
    </FormWrapper>
  );
};

/** Trocar senha, its own screen: the three fields and one button. */
export const PasswordForm: React.FC = () => {
  const {control, errors, isValid, loading, handleEditAccount} = useAccount();
  const {goBack} = useNavigation();
  const newPassword = useWatch({control, name: 'newPassword'});
  const {showFirstError, place, scrollProps} = useFirstError(control, errors, [
    {name: 'currentPassword', label: t('account.currentPassword')},
    {name: 'newPassword', label: t('account.newPassword')},
    {name: 'passwordConfirmation', label: t('account.confirmPassword')},
  ]);

  const handleSend = async () => {
    if (await handleEditAccount()) {
      goBack();
    } else {
      // Nothing to show when the toast said why.
      showFirstError();
    }
  };

  return (
    <FormWrapper
      {...scrollProps}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled">
      <Card>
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
              place={place('currentPassword')}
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
              place={place('newPassword')}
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
              place={place('passwordConfirmation')}
              isError={!!errors?.passwordConfirmation?.message}
              messageError={errors?.passwordConfirmation?.message}
            />
          )}
        />
      </Card>
      <Footer>
        <DefaultButton
          onPress={() => handleSend()}
          title={t('account.savePassword')}
          type={'PRIMARY'}
          loading={loading}
          disabled={!newPassword || !isValid || loading}
        />
      </Footer>
    </FormWrapper>
  );
};

const styles = StyleSheet.create({
  content: {padding: 16},
});
