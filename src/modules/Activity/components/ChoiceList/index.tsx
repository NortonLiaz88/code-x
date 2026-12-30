import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';

import {feedback} from '../../../../hooks/useFeedback';
import theme from '../../../../styles/theme';
import {Alternatives} from '../../models/lesson';
import {looksLikeCode} from '../../utils/lesson-code';
import {ChoiceMark} from '../ChoiceMark';

export interface ChoiceOption {
  /** The option's letter in the lesson: a, b, c or d. */
  key: string;
  text: string;
}

/** The lesson's options in letter order, without empty ones. */
export const choiceOptions = (alternatives?: Alternatives): ChoiceOption[] =>
  Object.keys(alternatives ?? {})
    .sort()
    .map(key => ({key, text: alternatives![key]}))
    .filter(
      (option): option is ChoiceOption =>
        typeof option.text === 'string' && !!option.text.trim(),
    );

export interface ChoiceProps {
  options: ChoiceOption[];
  selected: string | null;
  onSelect: (key: string) => void;
  /** While the answer is being sent, and after a right one. */
  locked?: boolean;
}

/**
 * One answer out of a few: the sign-up's choice cards. The chosen card
 * has a thicker green line, a soft green ground and a filled circle, so
 * it shows by shape as well as colour. Screen readers hear radio buttons.
 */
export const ChoiceList: React.FC<ChoiceProps> = ({
  options,
  selected,
  onSelect,
  locked,
}) => (
  <View accessibilityRole="radiogroup" style={styles.list}>
    {options.map(option => {
      const checked = option.key === selected;
      return (
        <Pressable
          key={option.key}
          accessibilityRole="radio"
          accessibilityLabel={option.text}
          accessibilityState={{checked, disabled: !!locked}}
          disabled={locked}
          onPress={() => {
            feedback('selected');
            onSelect(option.key);
          }}
          testID={`lesson-option-${option.key}`}
          style={({pressed}) => [
            styles.card,
            checked && styles.cardChecked,
            pressed && styles.pressed,
          ]}>
          <ChoiceMark checked={checked} />
          <Text
            style={[styles.text, looksLikeCode(option.text) && styles.code]}>
            {option.text}
          </Text>
        </Pressable>
      );
    })}
  </View>
);

const styles = StyleSheet.create({
  list: {
    gap: theme.spacing.m,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.m,
    minHeight: 60,
    // One less than the chosen card's padding, so the thicker line of
    // the chosen card doesn't move the text.
    paddingVertical: theme.spacing.m + 1,
    paddingHorizontal: theme.spacing.l + 1,
    borderRadius: theme.radii.card,
    borderWidth: 1,
    borderColor: theme.colors.lineStrong,
    backgroundColor: theme.colors.surface,
  },
  cardChecked: {
    paddingVertical: theme.spacing.m,
    paddingHorizontal: theme.spacing.l,
    borderWidth: 2,
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.tint,
  },
  pressed: {
    backgroundColor: theme.colors.ground,
  },
  text: {
    flex: 1,
    fontFamily: theme.fonts.bold,
    fontSize: 16,
    lineHeight: 22,
    color: theme.colors.ink,
  },
  // An option that is a piece of code keeps its lines and indentation.
  code: {
    fontFamily: 'monospace',
    fontSize: 14,
    lineHeight: 20,
  },
});
