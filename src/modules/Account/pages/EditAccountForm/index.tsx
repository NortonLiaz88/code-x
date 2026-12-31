import React from 'react';
import {useNavigation} from '@react-navigation/native';

import {PageWrapper} from '../../../../components/Common/styles';
import {useAccount} from '../../hooks/account';
import {AccountForm, PasswordForm} from '../../components/Form';
import {t} from '../../../../i18n';
import {AppHeader} from '../../../../components/AppHeader';
import {KeyboardRoom} from '../../../../components/KeyboardRoom';

/** Configurações: no profile card here, so the switches come first. */
export const EditAccountHomePage: React.FC = () => {
  const {fetchProfile} = useAccount();
  const {goBack} = useNavigation();

  React.useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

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
