/* eslint-disable react-native/no-inline-styles */
import React from 'react';
import CurvedList from '../../modules/Home/components/Path';
import {Content, ContentWrapper, HeaderWrapper} from './styles';
import {PageWrapper} from '../../components/Common/styles';
import {renderLanguageIcon} from '../../modules/Home/components/LanguageIcons';
import GemIcon from '../../assets/vectors/buttons/gems.svg';
import FireIcon from '../../assets/vectors/buttons/fire.svg';
import {useFocusEffect} from '@react-navigation/native';
import {useHome} from '../../modules/Home/hooks/use-home';

export default function Home() {
  const {course, profile, fetchCourses, fetchProfile} = useHome();

  useFocusEffect(
    React.useCallback(() => {
      async function initPage() {
        await Promise.all([fetchCourses(), fetchProfile()]);
      }
      initPage();
    }, []),
  );

  return (
    <PageWrapper>
      {course && (
        <HeaderWrapper>
          <ContentWrapper>
            {renderLanguageIcon(course?.language)}
            <Content>{course?.language}</Content>
          </ContentWrapper>
          <ContentWrapper>
            <FireIcon width={30} height={30} />
            <Content>{profile?.progress?.consecutiveDays}</Content>
          </ContentWrapper>
          <ContentWrapper>
            <GemIcon width={30} height={30} />
            <Content>{profile?.progress?.accumulatedDiamonds}</Content>
          </ContentWrapper>
        </HeaderWrapper>
      )}
      <CurvedList activities={course?.activities ?? []} />
    </PageWrapper>
  );
}
