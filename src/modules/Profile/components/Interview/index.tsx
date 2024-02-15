import React from 'react';
import Logo from '../../../../assets/vectors/logo.svg';
import {InterviewWrapper} from './styles';
import Bubble from '../../../../components/Bubble';

interface Props {
  text: string;
}

export default function Interview({text}: Props) {
  return (
    <InterviewWrapper>
      <Logo width={140} height={140} />
      <Bubble text={text} />
    </InterviewWrapper>
  );
}
