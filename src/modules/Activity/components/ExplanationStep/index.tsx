import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import {InfoCircle} from 'iconsax-react-native';

import {t} from '../../../../i18n';
import {codeText} from '../../../../styles/code';
import theme from '../../../../styles/theme';
import {StepVariable} from '../../models/lesson';
import {ShownStep} from '../../utils/lesson-shape';
import {spokenOutput} from '../../utils/spoken-code';
import {LessonCode} from '../LessonCode';

// The text of a step is one or two sentences: three lines on a phone.
// With room for three, the code under it starts at the same height in
// every step.
const TEXT_LINES = 3;
// A monospace character is a little over 0.6 em wide, rounded up.
const CHARACTER = codeText.fontSize * 0.61;
const NAME_MAX_SHARE = 0.45;

/** One segment a step, filled up to this one. Decoration: the words say it. */
export const StepBar: React.FC<{step: number; total: number}> = ({
  step,
  total,
}) => (
  <View
    style={styles.segments}
    accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants"
    testID="explanation-bar">
    {Array.from({length: total}, (_, index) => (
      <View key={index} style={[styles.segment, index < step && styles.done]} />
    ))}
  </View>
);

/**
 * A step's sentences. What is between `backticks` is code: bold and in
 * the code font, so it differs by more than colour.
 */
const StepText: React.FC<{text: string}> = ({text}) => (
  <Text style={styles.text} testID="explanation-text">
    {text.split(/`([^`]+)`/).map((piece, index) =>
      index % 2 ? (
        <Text key={index} style={styles.inlineCode}>
          {piece}
        </Text>
      ) : (
        piece
      ),
    )}
  </Text>
);

/** A white box with a grey heading: what the code shows, or its values. */
const Box: React.FC<{title: string; children: React.ReactNode}> = ({
  title,
  children,
}) => (
  <View style={styles.box}>
    <Text style={styles.boxTitle} accessibilityRole="header">
      {title}
    </Text>
    {children}
  </View>
);

/** What the code prints. Lines never wrap: a long one scrolls sideways. */
const Output: React.FC<{output: string}> = ({output}) => (
  <Box title={t('lesson.steps.output')}>
    <ScrollView horizontal contentContainerStyle={styles.output}>
      <Text
        accessible
        accessibilityLabel={spokenOutput(output)}
        style={styles.mono}
        testID="explanation-output">
        {output}
      </Text>
    </ScrollView>
  </Box>
);

/**
 * The message the program stops with. It wraps, so a long one is read
 * without scrolling sideways. An "i" and the words of the title say what
 * it is, in the greys of the other boxes: an error of the program is
 * something to learn here, not an alarm. A screen reader hears the title
 * and the message as one thing.
 */
const ProgramError: React.FC<{error: string}> = ({error}) => (
  <View
    accessible
    accessibilityLabel={`${t('lesson.steps.error')}: ${error}`}
    style={styles.box}
    testID="explanation-error">
    <View style={[styles.boxTitle, styles.errorTitle]}>
      <InfoCircle size={16} color={theme.colors.muted} />
      <Text style={styles.errorTitleText}>{t('lesson.steps.error')}</Text>
    </View>
    <Text style={[styles.mono, styles.output]}>{error}</Text>
  </View>
);

/**
 * Whether the names of these variables fit in a column of their own, on
 * less than half of the table. When one doesn't, as with a long name or
 * a large font, each value goes under its name instead.
 */
export const fitNameColumn = (
  variables: StepVariable[],
  width: number,
  fontScale: number,
) => {
  const table = width - 2 * theme.spacing.l - 2 * (1 + theme.spacing.m);
  return nameColumn(variables, fontScale) <= table * NAME_MAX_SHARE;
};

const nameColumn = (variables: StepVariable[], fontScale: number) =>
  Math.max(0, ...variables.map(variable => variable.name.length)) *
  CHARACTER *
  fontScale;

/** The variables after the code ran, one a row: its name, then its value. */
const Variables: React.FC<{variables: StepVariable[]}> = ({variables}) => {
  const {width, fontScale} = useWindowDimensions();
  const inColumns = fitNameColumn(variables, width, fontScale);
  return (
    <Box title={t('lesson.steps.variables')}>
      {variables.map((variable, index) => (
        <View
          key={index}
          accessible
          accessibilityLabel={t('lesson.steps.variable', {
            name: variable.name,
            value: spokenOutput(variable.value),
          })}
          style={[
            styles.variable,
            inColumns && styles.variableColumns,
            index > 0 && styles.variableNext,
          ]}
          testID={`explanation-variable-${index + 1}`}>
          <Text
            style={[
              styles.mono,
              styles.name,
              inColumns && {width: nameColumn(variables, fontScale)},
            ]}>
            {variable.name}
          </Text>
          <Text style={[styles.mono, inColumns && styles.value]}>
            {variable.value}
          </Text>
        </View>
      ))}
    </Box>
  );
};

interface Props {
  step: ShownStep;
  /** Counted from 1. */
  number: number;
  total: number;
  /** To send a screen reader to the step's title. */
  titleRef?: React.Ref<React.ComponentRef<typeof Text>>;
}

/**
 * One step of an explanation: where it is among the steps in words, its
 * title, one or two sentences and, when the step has them, an example of
 * code, what it shows, the error it stops with and the values it leaves. Nothing moves.
 */
export const ExplanationStep: React.FC<Props> = ({
  step,
  number,
  total,
  titleRef,
}) => (
  <View style={styles.step}>
    <Text style={styles.count} testID="explanation-count">
      {t('lesson.steps.step', {step: number, total})}
    </Text>
    <Text
      ref={titleRef}
      style={styles.title}
      accessibilityRole="header"
      testID="explanation-title">
      {step.title}
    </Text>
    <StepText text={step.text} />
    {step.code !== null && (
      <LessonCode code={step.code} label={t('lesson.steps.code')} />
    )}
    {step.output !== null && <Output output={step.output} />}
    {step.error !== null && <ProgramError error={step.error} />}
    {step.variables.length > 0 && <Variables variables={step.variables} />}
  </View>
);

const styles = StyleSheet.create({
  segments: {
    flexDirection: 'row',
    gap: theme.spacing.xs,
  },
  segment: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: theme.colors.line,
  },
  done: {
    backgroundColor: theme.colors.primary,
  },
  step: {
    gap: theme.spacing.l,
  },
  count: {
    ...theme.type.caption,
    fontFamily: theme.fonts.extraBold,
    color: theme.colors.muted,
  },
  title: {
    ...theme.type.heading,
    color: theme.colors.ink,
  },
  text: {
    ...theme.type.body,
    minHeight: TEXT_LINES * theme.type.body.lineHeight,
    color: theme.colors.text,
  },
  inlineCode: {
    fontFamily: 'monospace',
    fontWeight: 'bold',
    fontSize: codeText.fontSize,
    color: theme.colors.ink,
  },
  box: {
    borderRadius: theme.radii.field,
    borderWidth: 1,
    borderColor: theme.colors.lineStrong,
    backgroundColor: theme.colors.surface,
    overflow: 'hidden',
  },
  boxTitle: {
    ...theme.type.caption,
    fontFamily: theme.fonts.bold,
    paddingVertical: 6,
    paddingHorizontal: theme.spacing.m,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.line,
    backgroundColor: theme.colors.ground,
    color: theme.colors.muted,
  },
  errorTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  errorTitleText: {
    ...theme.type.caption,
    fontFamily: theme.fonts.bold,
    flex: 1,
    color: theme.colors.muted,
  },
  output: {
    paddingVertical: 10,
    paddingHorizontal: theme.spacing.m,
  },
  mono: {
    ...codeText,
    color: theme.colors.ink,
  },
  variable: {
    paddingVertical: theme.spacing.s,
    paddingHorizontal: theme.spacing.m,
  },
  variableColumns: {
    flexDirection: 'row',
    gap: theme.spacing.l,
  },
  variableNext: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.line,
  },
  name: {
    fontWeight: 'bold',
  },
  // Beside the names' column; a long value wraps in its own.
  value: {
    flex: 1,
    minWidth: 0,
  },
});
