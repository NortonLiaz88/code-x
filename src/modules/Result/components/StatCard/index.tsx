import React from 'react';
import {StyleSheet, Text, View} from 'react-native';

import theme from '../../../../styles/theme';

type Icon = React.ComponentType<{color?: string; size?: number}>;

interface RowProps {
  icon: Icon;
  label: string;
  /** A second, smaller line: what the number means. */
  hint?: string;
  testID?: string;
}

/**
 * One line of a result card: a drawing in a soft circle, an amount with
 * its unit and sometimes what it means. A screen reader hears the row as
 * one item; the drawing is decoration.
 */
export const StatRow: React.FC<RowProps> = ({
  icon: IconDrawing,
  label,
  hint,
  testID,
}) => (
  <View
    accessible
    accessibilityLabel={hint ? `${label}. ${hint}` : label}
    style={[styles.row, !!hint && styles.rowWithHint]}
    testID={testID}>
    <View style={styles.icon}>
      <IconDrawing color={theme.colors.primary} size={22} />
    </View>
    <View style={styles.words}>
      <Text style={styles.label}>{label}</Text>
      {!!hint && <Text style={styles.hint}>{hint}</Text>}
    </View>
  </View>
);

interface CardProps {
  title: string;
  children: React.ReactNode;
  testID?: string;
}

/** A small grey heading over a white card of rows, like a list group. */
export const StatCard: React.FC<CardProps> = ({title, children, testID}) => {
  const rows = React.Children.toArray(children).filter(Boolean);
  return (
    <View style={styles.section} testID={testID}>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      <View style={styles.card}>
        {rows.map((row, index) => (
          <React.Fragment key={index}>
            {index > 0 && <View style={styles.divider} />}
            {row}
          </React.Fragment>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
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
  divider: {
    height: 1,
    backgroundColor: theme.colors.line,
  },
  row: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.m,
    paddingVertical: theme.spacing.s,
    paddingHorizontal: theme.spacing.l,
  },
  rowWithHint: {
    minHeight: 68,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.tint,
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
});
