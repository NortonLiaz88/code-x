import React from 'react';

import Bubble from '../Bubble';
import Logi from '../Logi';
import {InterviewImageWrapper, InterviewWrapper} from './styles';

interface Props {
  text: string;
}

export default function Interview({text}: Props) {
  return (
    <InterviewWrapper>
      <InterviewImageWrapper>
        {/* Decoration: the bubble beside it carries the words. */}
        <Logi size={112} />
      </InterviewImageWrapper>

      <Bubble text={text} />
    </InterviewWrapper>
  );
}
