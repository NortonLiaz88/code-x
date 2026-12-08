import React from 'react';
import {PageWrapper} from '../../../../components/Common/styles';
import {DetailsComponent} from '../../components/Details';
import {useNavigation} from '@react-navigation/native';
import {useAccount} from '../../hooks/account';
import {AccountForm} from '../../components/Form';
import {t} from '../../../../i18n';
import {AppHeader} from '../../../../components/AppHeader';

export const EditAccountHomePage: React.FC = () => {
  const {fetchProfile} = useAccount();
  const {navigate} = useNavigation();

  React.useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  return (
    <PageWrapper>
      <AppHeader
        title={t('account.editTitle')}
        onBack={() => navigate('AccountHome')}
      />
      <DetailsComponent />
      <AccountForm />
    </PageWrapper>
  );
};
