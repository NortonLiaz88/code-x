import React, {useState} from 'react';
import {ScrollView, StyleSheet, Text} from 'react-native';

import DefaultButton from '../../../../components/DefaultButton';
import {ConnectionError} from '../../../../models/connection-error';
import {requestPasswordReset} from '../../../PasswordReset/service/password-reset-service';
import {PROVIDER_NAMES, SocialProvider} from '../../../SocialLogin/providers';
import theme from '../../../../styles/theme';
import {announce} from '../../../../utils/screenReader';
import {showToast} from '../../../../utils/toast';
import {t} from '../../../../i18n';

interface Props {
  email: string;
  socialLogins: SocialProvider[];
}

/**
 * Trocar senha, for an account that opens only with Google, GitHub or
 * Facebook: there is no current password to ask for, so a new one is made
 * with the link that goes to the email.
 */
export const NoPassword: React.FC<Props> = ({email, socialLogins}) => {
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const providers = socialLogins.map(one => PROVIDER_NAMES[one]).join(', ');

  const send = async () => {
    setSending(true);
    try {
      await requestPasswordReset(email);
      setSent(true);
      announce(t('passwordReset.sent'));
    } catch (err) {
      showToast({
        type: 'error',
        title:
          err instanceof ConnectionError
            ? t('common.noConnection')
            : t('common.error'),
        message:
          err instanceof Error ? err.message : t('passwordReset.requestFailed'),
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.text}>{t('account.noPassword', {providers})}</Text>
      <Text style={styles.text}>{t('account.noPasswordHow', {email})}</Text>
      <Text style={styles.text}>
        {t('account.noPasswordAfter', {providers})}
      </Text>
      {sent ? (
        <Text style={styles.text}>{t('passwordReset.sent')}</Text>
      ) : (
        <DefaultButton
          title={t('passwordReset.sendLink')}
          type={'PRIMARY'}
          loading={sending}
          disabled={sending}
          onPress={send}
        />
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  content: {padding: theme.spacing.l, gap: theme.spacing.l},
  text: {...theme.type.body, color: theme.colors.text},
});
