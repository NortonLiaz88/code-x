import React from 'react';
import {InterviewWrapper, Wrapper} from './styles';
import ProgressBar from '../../components/ProgressBar';
import Interview from '../../modules/Profile/components/Interview';

export default function Profile() {
  return (
    <Wrapper>
      <ProgressBar progress={0.3} />
      <InterviewWrapper>
        <Interview
          text={'Quanto que você conhece sobre linguagem de programação ?'}
        />
      </InterviewWrapper>
    </Wrapper>
  );
}
