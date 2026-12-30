import React from 'react';
import {ScrollView, StyleSheet, Text, View} from 'react-native';
import {InfoCircle, TickCircle, Warning2} from 'iconsax-react-native';
import Svg, {Circle, Path} from 'react-native-svg';

import {Fade} from '../../../../components/Fade';
import {codeColors, codeText} from '../../../../styles/code';
import theme from '../../../../styles/theme';

export type ResultKind =
  | 'correct'
  | 'notYet'
  | 'sendFailed'
  /** The student asked to see the right answer, and here it is. */
  | 'shown'
  | 'revealFailed';

interface Props {
  kind: ResultKind;
  title: string;
  body?: string;
  /** The lesson's hint, after a wrong answer. */
  hint?: string;
  /**
   * The right answer as code, for a shown answer that the lesson's own
   * controls can't hold.
   */
  code?: string;
}

// An "i" in a circle, from the design: iconsax has none in this weight.
const Information: React.FC<{size: number; color: string}> = ({
  size,
  color,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx={12} cy={12} r={9.2} stroke={color} strokeWidth={1.6} />
    <Path
      d="M12 11.2v5.2M12 7.8v.1"
      stroke={color}
      strokeWidth={1.6}
      strokeLinecap="round"
    />
  </Svg>
);

const ICONS = {
  correct: TickCircle,
  notYet: InfoCircle,
  sendFailed: Warning2,
  shown: Information,
  revealFailed: Warning2,
};

/**
 * What happened to the answer, in words, under the answer itself. Each kind
 * has its own icon and words, and a right answer also has a green frame,
 * so they differ by more than colour. A wrong answer is plain and calm: no
 * red. A shown answer is plain too: it is not the student's success.
 * It fades in, or just appears with Reduce motion on. The lesson hook
 * announces the same words to screen readers.
 */
export const ResultPanel: React.FC<Props> = ({
  kind,
  title,
  body,
  hint,
  code,
}) => {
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
          {!!code && (
            // Lines never wrap, as in the lesson's code: long ones scroll.
            <View style={styles.codeCard}>
              <ScrollView horizontal contentContainerStyle={styles.codePad}>
                <Text style={styles.code} testID="lesson-shown-code">
                  {code}
                </Text>
              </ScrollView>
            </View>
          )}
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
  codeCard: {
    marginVertical: theme.spacing.xs,
    borderRadius: theme.radii.field,
    backgroundColor: codeColors.card,
    overflow: 'hidden',
  },
  codePad: {
    padding: theme.spacing.m,
  },
  code: codeText,
});
