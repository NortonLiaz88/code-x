/* eslint-disable react-native/no-inline-styles */
import React from 'react';
import {Image} from 'react-native';

import Bubble from '../../../../components/Bubble';
import {InterviewImageWrapper, InterviewWrapper} from './styles';

interface Props {
  text: string;
}

export default function Interview({text}: Props) {
  return (
    <InterviewWrapper>
      <InterviewImageWrapper>
        <Image
          style={{flex: 1, aspectRatio: 1.5, resizeMode: 'contain'}}
          source={require('../../../../assets/images/logo/logo.png')}
        />
      </InterviewImageWrapper>

      <Bubble text={text} />
    </InterviewWrapper>
  );
}
