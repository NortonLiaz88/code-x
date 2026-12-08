import React from 'react';

import Logi from '../Logi';
import {InterviewQuestion, InterviewWrapper} from './styles';

interface Props {
  text: string;
}

/**
 * A sign-up question: small Logi beside it, the question as the screen's
 * heading. The question gets the room; Logi stays small.
 */
export default function Interview({text}: Props) {
  return (
    <InterviewWrapper>
      {/* Decoration: the question is what screen readers need. */}
      <Logi size={44} />
      <InterviewQuestion accessibilityRole="header">{text}</InterviewQuestion>
    </InterviewWrapper>
  );
}
