import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';

import {feedback} from '../../../../hooks/useFeedback';
import theme from '../../../../styles/theme';
import {ChoiceMark} from '../../../Activity/components/ChoiceMark';

export interface RadioOption<Value extends string> {
  value: Value;
  label: string;
  hint: string;
}

interface Props<Value extends string> {
  /** The group's name, a heading above it. */
  title: string;
  options: RadioOption<Value>[];
  selected: Value | null;
  onSelect: (value: Value) => void;
  /** While the choice is being saved. */
  locked?: boolean;
  /** A short note under the card. */
  footnote?: string;
  /** To send a screen reader to the group's name. */
  titleRef?: React.Ref<React.ComponentRef<typeof Text>>;
  testID: string;
}

/**
 * One choice out of a few, as rows of one card: the List component's
 * look with the lessons' radio mark. The chosen row has a filled circle
 * and a soft green ground, so it shows by shape as well as colour.
 */
export function RadioRows<Value extends string>({
  title,
  options,
  selected,
  onSelect,
  locked,
  footnote,
  titleRef,
  testID,
}: Props<Value>) {
  return (
    <View style={styles.group}>
      <Text ref={titleRef} accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      {/* Without a name of its own: TalkBack would stop here and say the
          title a second time. */}
      <View accessibilityRole="radiogroup" style={styles.card}>
        {options.map((option, index) => {
          const checked = option.value === selected;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityLabel={option.label}
              accessibilityHint={option.hint}
              accessibilityState={{checked, disabled: !!locked}}
              disabled={locked}
              onPress={() => {
                feedback('selected');
                onSelect(option.value);
              }}
              testID={`${testID}-${option.value}`}
              style={({pressed}) => [
                styles.row,
                index > 0 && styles.rowLine,
                checked && styles.rowChecked,
                pressed && !checked && styles.pressed,
              ]}>
              <ChoiceMark checked={checked} />
              <View style={styles.words}>
                <Text style={styles.label}>{option.label}</Text>
                <Text style={styles.hint}>{option.hint}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
      {!!footnote && <Text style={styles.footnote}>{footnote}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    gap: theme.spacing.s,
  },
  title: {
    fontFamily: theme.fonts.extraBold,
    fontSize: 14,
    lineHeight: 20,
    color: theme.colors.muted,
    marginHorizontal: theme.spacing.xs,
  },
  card: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: theme.colors.line,
    borderRadius: theme.radii.card,
    backgroundColor: theme.colors.surface,
  },
  row: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: theme.spacing.s,
    paddingHorizontal: theme.spacing.l,
  },
  rowLine: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.line,
  },
  rowChecked: {
    backgroundColor: theme.colors.tint,
  },
  pressed: {
    backgroundColor: theme.colors.ground,
  },
  words: {
    flex: 1,
    minWidth: 0,
  },
  label: {
    fontFamily: theme.fonts.bold,
    fontSize: 16,
    lineHeight: 22,
    color: theme.colors.ink,
  },
  hint: {
    ...theme.type.caption,
    fontFamily: theme.fonts.regular,
    color: theme.colors.muted,
  },
  footnote: {
    ...theme.type.caption,
    fontFamily: theme.fonts.regular,
    color: theme.colors.muted,
    marginHorizontal: theme.spacing.xs,
  },
});

export default RadioRows;
