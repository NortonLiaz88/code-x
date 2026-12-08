import React from 'react';
import {ScrollView, StyleSheet} from 'react-native';
import {useNavigation} from '@react-navigation/native';

import {PageWrapper} from '../../../../components/Common/styles';
import {DetailsComponent} from '../../components/Details';
import {useAccount} from '../../hooks/account';
import {CourseDetails} from '../../components/Course';
import {Statistics} from '../../components/Statistics';
import {isSectionEnabled} from '../../../../config/sections';
import {PrivacySettings} from '../../../Privacy/components/PrivacySettings';
import {t} from '../../../../i18n';
import {AppHeader} from '../../../../components/AppHeader';
import {ListGroup, ListRow} from '../../../../components/List';
import theme from '../../../../styles/theme';

export const AccountHomePage: React.FC = () => {
  const {fetchProfile} = useAccount();
  const {navigate} = useNavigation();

  React.useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  return (
    <PageWrapper style={styles.page}>
      {/* A tab's first screen: no back button, the tab bar is the way out. */}
      <AppHeader title={t('account.title')} />
      <ScrollView contentContainerStyle={styles.content}>
        <DetailsComponent />
        <ListGroup title={t('account.preferences')}>
          <ListRow
            label={t('account.settings')}
            hint={t('account.settingsHint')}
            onPress={() => navigate('AccountEdit')}
          />
        </ListGroup>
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

const styles = StyleSheet.create({
  page: {backgroundColor: theme.colors.ground},
  content: {padding: theme.spacing.l},
});
