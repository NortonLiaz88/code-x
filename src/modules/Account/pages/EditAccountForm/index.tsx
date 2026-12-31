import React from 'react';
import {useFocusEffect, useNavigation} from '@react-navigation/native';

import {PageWrapper} from '../../../../components/Common/styles';
import {useAccount} from '../../hooks/account';
import {AccountForm, PasswordForm} from '../../components/Form';
import {t} from '../../../../i18n';
import {AppHeader} from '../../../../components/AppHeader';
import {KeyboardRoom} from '../../../../components/KeyboardRoom';

/** Configurações: no profile card here, so the switches come first. */
export const EditAccountHomePage: React.FC = () => {
  const {fetchProfile, refreshProfile} = useAccount();
  const {goBack} = useNavigation();

  React.useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  // Coming back from Trocar email, the row shows the new email. The form
  // is not loaded again: a name half typed stays as it was.
  const opened = React.useRef(false);
  useFocusEffect(
    React.useCallback(() => {
      if (opened.current) {
        refreshProfile();
      }
      opened.current = true;
    }, [refreshProfile]),
  );

  return (
    <PageWrapper>
      <KeyboardRoom>
        <AppHeader title={t('account.editTitle')} onBack={goBack} />
        <AccountForm />
      </KeyboardRoom>
    </PageWrapper>
  );
};

export const AccountPasswordPage: React.FC = () => {
  const {fetchProfile} = useAccount();
  const {goBack} = useNavigation();

  React.useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  return (
    <PageWrapper>
      <KeyboardRoom>
        <AppHeader title={t('account.changePassword')} onBack={goBack} />
        <PasswordForm />
      </KeyboardRoom>
    </PageWrapper>
  );
};
