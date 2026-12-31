import React from 'react';
import {
  CourseDetailContent,
  CourseDetailItem,
  CourseDetailSubtitle,
  CourseDetailsWrapper,
  CourseDetailTitle,
} from './styles';
import {useAccount} from '../../hooks/account';
import Level from '../../../../assets/vectors/account/level.svg';
import Xp from '../../../../assets/vectors/account/experience.svg';
import {renderLanguageIcon} from '../../../Home/components/LanguageIcons';
import {Language} from '../../../../enums';
import {languageName} from '../../../../utils/programming';

export const CourseDetails: React.FC = () => {
  const {profile} = useAccount();

  return (
    <CourseDetailsWrapper>
      <CourseDetailItem>
        <CourseDetailTitle>{'1'}</CourseDetailTitle>
        <CourseDetailContent>
          <CourseDetailSubtitle>{'level'}</CourseDetailSubtitle>
          <Level />
        </CourseDetailContent>
      </CourseDetailItem>

      <CourseDetailItem>
        <CourseDetailTitle>{profile?.experience}</CourseDetailTitle>
        <CourseDetailContent>
          <CourseDetailSubtitle>{'Xp'}</CourseDetailSubtitle>
          <Xp />
        </CourseDetailContent>
      </CourseDetailItem>

      <CourseDetailItem>
        <CourseDetailTitle>
          {languageName(profile?.profile.activeProgrammingLanguage)}
        </CourseDetailTitle>
        <CourseDetailContent>
          <CourseDetailSubtitle>
            {renderLanguageIcon(
              profile?.profile.activeProgrammingLanguage as Language,
            )}
          </CourseDetailSubtitle>
        </CourseDetailContent>
      </CourseDetailItem>
    </CourseDetailsWrapper>
  );
};
