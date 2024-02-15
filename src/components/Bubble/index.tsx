import React from 'react';
import {BubbleText, BubbleWrapper} from './styles';

interface Props {
  text: string;
}
export default function Bubble({text}: Props) {
  return (
    <BubbleWrapper>
      <BubbleText>{text}</BubbleText>
    </BubbleWrapper>
  );
}
