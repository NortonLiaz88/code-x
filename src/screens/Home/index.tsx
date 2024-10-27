/* eslint-disable react-native/no-inline-styles */
import React from 'react';
import CurvedList from '../../modules/Home/components/Path';
import {Content, ContentWrapper, HeaderWrapper} from './styles';
import {PageWrapper} from '../../components/Common/styles';
import {renderLanguageIcon} from '../../modules/Home/components/LanguageIcons';
import {Language} from '../../enums';
import GemIcon from '../../assets/vectors/buttons/gems.svg';
import FireIcon from '../../assets/vectors/buttons/fire.svg';

export default function Home() {
  return (
    <PageWrapper>
      <HeaderWrapper>
        <ContentWrapper>
          {renderLanguageIcon(Language.Python)}
          <Content>{Language.Python}</Content>
        </ContentWrapper>
        <ContentWrapper>
          <FireIcon width={30} height={30} />
          <Content>{Language.Python}</Content>
        </ContentWrapper>
        <ContentWrapper>
          <GemIcon width={30} height={30} />
          <Content>{Language.Python}</Content>
        </ContentWrapper>
      </HeaderWrapper>
      <CurvedList />
    </PageWrapper>
  );
}
