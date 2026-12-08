import React from 'react';
import {useNavigation} from '@react-navigation/native';

import {PageWrapper} from '../../../../components/Common/styles';
import {useAccount} from '../../hooks/account';
import {AccountForm, PasswordForm} from '../../components/Form';
import {t} from '../../../../i18n';
import {AppHeader} from '../../../../components/AppHeader';

/** Configurações: no profile card here, so the switches come first. */
export const EditAccountHomePage: React.FC = () => {
  const {fetchProfile} = useAccount();
  const {goBack} = useNavigation();

  React.useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  return (
    <PageWrapper>
      <AppHeader title={t('account.editTitle')} onBack={goBack} />
      <AccountForm />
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
      <AppHeader title={t('account.changePassword')} onBack={goBack} />
      <PasswordForm />
    </PageWrapper>
  );
};
