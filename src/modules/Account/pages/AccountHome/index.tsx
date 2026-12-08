import React from 'react';
import {PageWrapper} from '../../../../components/Common/styles';
import {DetailsComponent} from '../../components/Details';
import {ScrollView} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {Setting2} from 'iconsax-react-native';
import {useAccount} from '../../hooks/account';
import {CourseDetails} from '../../components/Course';
import {Statistics} from '../../components/Statistics';
import {isSectionEnabled} from '../../../../config/sections';
import {PrivacySettings} from '../../../Privacy/components/PrivacySettings';
import {t} from '../../../../i18n';
import {AppHeader} from '../../../../components/AppHeader';

export const AccountHomePage: React.FC = () => {
  const {fetchProfile} = useAccount();
  const {navigate} = useNavigation();

  React.useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  return (
    <PageWrapper>
      {/* A tab's first screen: no back button, the tab bar is the way out. */}
      <AppHeader
        title={t('account.title')}
        actions={[
          {
            icon: Setting2,
            label: t('account.editTitle'),
            onPress: () => navigate('AccountEdit'),
          },
        ]}
      />
      <ScrollView>
        <DetailsComponent />
        {isSectionEnabled('courseProgress') && (
          <>
            <CourseDetails />
            <Statistics />
          </>
        )}
        <PrivacySettings />
      </ScrollView>
    </PageWrapper>
  );
};
