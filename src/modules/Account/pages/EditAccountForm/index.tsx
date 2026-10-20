import React from 'react';
import {PageWrapper} from '../../../../components/Common/styles';
import {ProfileHeader} from '../../components/Header';
import {DetailsComponent} from '../../components/Details';
import {View} from 'react-native';
import {heightPercentageToDP} from 'react-native-responsive-screen';
import {useAccount} from '../../hooks/account';
import {AccountForm} from '../../components/Form';
import {t} from '../../../../i18n';

export const EditAccountHomePage: React.FC = () => {
  const {fetchProfile} = useAccount();

  React.useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  return (
    <PageWrapper>
      <View style={{height: heightPercentageToDP(2.4)}} />
      <ProfileHeader title={t('account.editTitle')} hasEdit={false} />
      <DetailsComponent />
      <AccountForm />
    </PageWrapper>
  );
};
