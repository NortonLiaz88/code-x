import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {Switch} from 'react-native-paper';
import {ArrowRight2} from 'iconsax-react-native';

import {Pulse} from '../Pulse';
import {useSpokenLoading} from '../../hooks/useSpokenLoading';
import theme from '../../styles/theme';

/**
 * Grouped rows from the refresh canvas: a small grey title, a white card
 * with thin lines between rows, and an optional note under it. Rows are
 * at least 56 dp tall (68 with a hint), and the whole row is the target.
 */

interface GroupProps {
  title?: string;
  /** A short note under the card, such as how the rows save. */
  footnote?: string;
  /** To send a screen reader to the title. */
  titleRef?: React.Ref<React.ComponentRef<typeof Text>>;
  children: React.ReactNode;
}

export const ListGroup: React.FC<GroupProps> = ({
  title,
  footnote,
  titleRef,
  children,
}) => {
  const rows = React.Children.toArray(children).filter(Boolean);
  return (
    <View style={styles.group}>
      {!!title && (
        <Text
          ref={titleRef}
          style={styles.groupTitle}
          accessibilityRole="header">
          {title}
        </Text>
      )}
      <View style={styles.card}>
        {rows.map((row, index) => (
          <React.Fragment key={index}>
            {index > 0 && <View style={styles.divider} />}
            {row}
          </React.Fragment>
        ))}
      </View>
      {!!footnote && <Text style={styles.footnote}>{footnote}</Text>}
    </View>
  );
};

const RowText: React.FC<{
  label: string;
  hint?: string;
  danger?: boolean;
  lines?: number;
}> = ({label, hint, danger, lines}) => (
  <View style={styles.rowText}>
    <Text numberOfLines={lines} style={[styles.label, danger && styles.danger]}>
      {label}
    </Text>
    {!!hint && <Text style={styles.hint}>{hint}</Text>}
  </View>
);

interface RowProps {
  label: string;
  /** Something before the text, such as an agent's shape. */
  leading?: React.ReactNode;
  hint?: string;
  onPress: () => void;
  /** An icon after the text instead of the chevron, such as a download. */
  icon?: React.ComponentType<{color?: string; size?: number}>;
  /** Red text for actions that delete something; no chevron. */
  danger?: boolean;
  loading?: boolean;
  disabled?: boolean;
  testID?: string;
}

export const ListRow: React.FC<RowProps> = ({
  label,
  leading,
  hint,
  onPress,
  icon: Icon,
  danger,
  loading,
  disabled,
  testID,
}) => {
  const press = useSpokenLoading(!!loading, onPress);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{disabled: !!disabled, busy: !!loading}}
      disabled={disabled || loading}
      onPress={press}
      testID={testID}
      style={({pressed}) => [
        styles.row,
        !!hint && styles.rowWithHint,
        pressed && styles.pressed,
      ]}>
      {leading}
      <RowText label={label} hint={hint} danger={danger} lines={2} />
      {loading ? (
        <Pulse color={theme.colors.muted} announce={false} />
      ) : Icon ? (
        <Icon color={theme.colors.muted} size={20} />
      ) : (
        !danger && <ArrowRight2 color={theme.colors.muted} size={18} />
      )}
    </Pressable>
  );
};

interface SwitchRowProps {
  label: string;
  /** What the switch changes, under the label. */
  hint?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  testID?: string;
}

// Paper's own grey for a switch that is off is 2.2:1 on white.
const TRACK_OFF = {false: theme.colors.lineStrong};

/**
 * A row that is one big switch: tapping anywhere on it flips it, and
 * screen readers hear one switch with its name, state and hint.
 */
export const SwitchRow: React.FC<SwitchRowProps> = ({
  label,
  hint,
  value,
  onValueChange,
  testID,
}) => (
  <Pressable
    accessibilityRole="switch"
    accessibilityLabel={label}
    accessibilityHint={hint}
    accessibilityState={{checked: value}}
    onPress={() => onValueChange(!value)}
    testID={testID}
    style={({pressed}) => [
      styles.row,
      !!hint && styles.rowWithHint,
      pressed && styles.pressed,
    ]}>
    <RowText label={label} hint={hint} />
    {/* Drawn only: the row takes the tap and speaks for it. */}
    <View
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden>
      <Switch
        value={value}
        color={theme.colors.primary}
        {...(!value && {trackColor: TRACK_OFF})}
      />
    </View>
  </Pressable>
);

const styles = StyleSheet.create({
  group: {
    gap: theme.spacing.s,
    marginBottom: theme.spacing.l,
  },
  groupTitle: {
    fontFamily: theme.fonts.extraBold,
    fontSize: 14,
    lineHeight: 20,
    color: theme.colors.muted,
    marginHorizontal: theme.spacing.xs,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.line,
    borderRadius: theme.radii.card,
    overflow: 'hidden',
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.line,
  },
  footnote: {
    ...theme.type.caption,
    fontFamily: theme.fonts.regular,
    color: theme.colors.muted,
    marginHorizontal: theme.spacing.xs,
  },
  row: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.m,
    paddingHorizontal: theme.spacing.l,
    paddingVertical: theme.spacing.s,
  },
  rowWithHint: {
    minHeight: 68,
  },
  pressed: {
    backgroundColor: theme.colors.ground,
  },
  rowText: {
    flex: 1,
    minWidth: 0,
  },
  label: {
    fontFamily: theme.fonts.bold,
    fontSize: 16,
    lineHeight: 22,
    color: theme.colors.ink,
  },
  danger: {
    color: theme.colors.danger,
  },
  hint: {
    ...theme.type.caption,
    fontFamily: theme.fonts.regular,
    color: theme.colors.muted,
  },
});
