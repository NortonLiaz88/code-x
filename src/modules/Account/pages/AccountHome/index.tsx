import React from 'react';
import {ScrollView, StyleSheet} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';

import {PageWrapper} from '../../../../components/Common/styles';
import {DetailsComponent} from '../../components/Details';
import {useAccount} from '../../hooks/account';
import {CourseProgress} from '../../components/CourseProgress';
import {ProgressStats} from '../../components/ProgressStats';
import {isSectionEnabled} from '../../../../config/sections';
import {PrivacySettings} from '../../../Privacy/components/PrivacySettings';
import {t} from '../../../../i18n';
import {AppHeader} from '../../../../components/AppHeader';
import {ListGroup, ListRow} from '../../../../components/List';
import theme from '../../../../styles/theme';

export const AccountHomePage: React.FC = () => {
  const {fetchProfile} = useAccount();
  const {navigate} = useNavigation();
  // MVP 2: the course and the progress, between the card and the groups.
  const withProgress = isSectionEnabled('courseProgress');

  // Each time the tab or the screen comes into view, not only the first:
  // a lesson finished or a name changed since then shows at once.
  useFocusEffect(
    React.useCallback(() => {
      fetchProfile();
    }, [fetchProfile]),
  );

  return (
    <PageWrapper style={styles.page}>
      {/* A tab's first screen: no back button, the tab bar is the way out. */}
      <AppHeader title={t('account.title')} />
      <ScrollView contentContainerStyle={styles.content}>
        <DetailsComponent tall={withProgress} />
        {withProgress && (
          <>
            <CourseProgress />
            <ProgressStats />
          </>
        )}
        <ListGroup title={t('account.preferences')}>
          <ListRow
            label={t('account.settings')}
            hint={t('account.settingsHint')}
            onPress={() => navigate('AccountEdit')}
          />
        </ListGroup>
        <ListGroup title={t('report.help')}>
          <ListRow
            label={t('report.title')}
            hint={t('report.rowHint')}
            onPress={() => navigate('ProblemReport', {screen: 'account'})}
            testID="account-report"
          />
        </ListGroup>
        <PrivacySettings />
      </ScrollView>
    </PageWrapper>
  );
};

const styles = StyleSheet.create({
  page: {backgroundColor: theme.colors.ground},
  content: {padding: theme.spacing.l},
});
