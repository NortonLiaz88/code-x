import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {InfoCircle, TickCircle, Warning2} from 'iconsax-react-native';

import {Fade} from '../../../../components/Fade';
import theme from '../../../../styles/theme';

export type ResultKind = 'correct' | 'notYet' | 'sendFailed';

interface Props {
  kind: ResultKind;
  title: string;
  body?: string;
  /** The lesson's hint, after a wrong answer. */
  hint?: string;
}

const ICONS = {
  correct: TickCircle,
  notYet: InfoCircle,
  sendFailed: Warning2,
};

/**
 * What happened to the answer, in words, under the answer itself. Each kind
 * has its own icon and a right answer also has a green frame, so they
 * differ by more than colour. A wrong answer is plain and calm: no red.
 * It fades in, or just appears with Reduce motion on. The lesson hook
 * announces the same words to screen readers.
 */
export const ResultPanel: React.FC<Props> = ({kind, title, body, hint}) => {
  const Icon = ICONS[kind];
  const correct = kind === 'correct';
  return (
    <Fade exit={false}>
      <View
        style={[styles.panel, correct && styles.correct]}
        testID={`lesson-result-${kind}`}>
        <View
          style={styles.icon}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants">
          <Icon
            size={24}
            variant={correct ? 'Bold' : 'Linear'}
            color={correct ? theme.colors.primary : theme.colors.text}
          />
        </View>
        <View style={styles.texts}>
          <Text style={styles.title}>{title}</Text>
          {!!hint && <Text style={styles.hint}>{hint}</Text>}
          {!!body && <Text style={styles.body}>{body}</Text>}
        </View>
      </View>
    </Fade>
  );
};

const styles = StyleSheet.create({
  panel: {
    flexDirection: 'row',
    gap: theme.spacing.m,
    padding: theme.spacing.m,
    borderRadius: theme.radii.card,
    borderWidth: 1,
    borderColor: theme.colors.lineStrong,
    backgroundColor: theme.colors.ground,
  },
  correct: {
    borderWidth: 2,
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.tint,
  },
  icon: {
    paddingTop: 2,
  },
  texts: {
    flex: 1,
    minWidth: 0,
    gap: theme.spacing.xs,
  },
  title: {
    ...theme.type.heading,
    color: theme.colors.ink,
  },
  hint: {
    ...theme.type.body,
    fontFamily: theme.fonts.semiBold,
    color: theme.colors.ink,
  },
  body: {
    ...theme.type.body,
    color: theme.colors.text,
  },
});
