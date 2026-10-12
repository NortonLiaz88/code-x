import React from 'react';
import {PageWrapper} from '../../../../components/Common/styles';
import {ProfileHeader} from '../../components/Header';
import {DetailsComponent} from '../../components/Details';
import {ScrollView, View} from 'react-native';
import {heightPercentageToDP} from 'react-native-responsive-screen';
import {useAccount} from '../../hooks/account';
import {CourseDetails} from '../../components/Course';
import {Statistics} from '../../components/Statistics';
import {isSectionEnabled} from '../../../../config/sections';
import {PrivacySettings} from '../../../Privacy/components/PrivacySettings';

export const AccountHomePage: React.FC = () => {
  const {fetchProfile} = useAccount();

  React.useEffect(() => {
    fetchProfile();
  }, []);

  return (
    <PageWrapper>
      <View style={{height: heightPercentageToDP(2.4)}} />
      <ProfileHeader title="Conta" hasEdit={true} />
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
