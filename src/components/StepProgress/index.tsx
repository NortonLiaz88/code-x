import React from 'react';
import {StyleSheet, Text, View} from 'react-native';

import RegisterHeader from '../RegisterHeader';
import theme from '../../styles/theme';
import {t} from '../../i18n';

interface Props {
  /** The current step, counted from 1. */
  step: number;
  total: number;
  onGoBack: () => void;
}

/**
 * The top of each sign-up step: back, "Passo 2 de 5" in words and one
 * segment per step, filled up to this one. Nothing moves between steps.
 */
export const StepProgress: React.FC<Props> = ({step, total, onGoBack}) => {
  const label = t('signUp.step', {step, total});
  return (
    <View style={styles.bar}>
      <RegisterHeader onGoBack={onGoBack} />
      <View
        style={styles.progress}
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={label}
        // TalkBack says it as a share, the one that is filled: 40 % on
        // step 2 of 5.
        accessibilityValue={{min: 0, max: total, now: step}}>
        <Text style={styles.label}>{label}</Text>
        <View style={styles.segments}>
          {Array.from({length: total}, (_, index) => (
            <View
              key={index}
              style={[styles.segment, index < step && styles.done]}
            />
          ))}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.s,
    paddingRight: 20,
  },
  progress: {
    flex: 1,
    gap: 6,
  },
  label: {
    ...theme.type.caption,
    fontFamily: theme.fonts.extraBold,
    color: theme.colors.muted,
  },
  segments: {
    flexDirection: 'row',
    gap: 4,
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
});

export default StepProgress;
