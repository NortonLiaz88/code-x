import React from 'react';
import {StyleSheet, Text} from 'react-native';

import Logi from '../Logi';
import {InterviewWrapper} from './styles';
import {useScreenTitle} from '../../hooks/useScreenTitle';
import theme from '../../styles/theme';

interface Props {
  text: string;
}

/**
 * A sign-up question: small Logi beside it, the question as the screen's
 * heading. The question gets the room; Logi stays small.
 */
export default function Interview({text}: Props) {
  const title = useScreenTitle();
  return (
    <InterviewWrapper>
      {/* Decoration: the question is what screen readers need. */}
      <Logi size={44} />
      <Text ref={title} accessibilityRole="header" style={styles.question}>
        {text}
      </Text>
    </InterviewWrapper>
  );
}

const styles = StyleSheet.create({
  question: {
    flex: 1,
    ...theme.type.title,
    color: theme.colors.ink,
  },
});
