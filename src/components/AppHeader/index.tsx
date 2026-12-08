import React from 'react';
import {StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {ArrowLeft2} from 'iconsax-react-native';

import theme from '../../styles/theme';
import {t} from '../../i18n';

export interface HeaderAction {
  /** An icon; it gets `color` and `size` from the header. */
  icon: React.ComponentType<{color?: string; size?: number}>;
  /** What a screen reader says, since the button has no text. */
  label: string;
  onPress: () => void;
  disabled?: boolean;
  testID?: string;
}

interface Props {
  title: string;
  /** A second line under the title, such as what the student came to do. */
  subtitle?: string;
  /** A small mark before the subtitle, such as the topic agent's shape. */
  subtitleIcon?: React.ReactNode;
  /** Shows a back chevron that calls this. Tab roots have none. */
  onBack?: () => void;
  /** Something before the title, such as Logi. */
  leading?: React.ReactNode;
  /** Up to two icon buttons on the right. */
  actions?: HeaderAction[];
}

const ICON = 24;
const TOUCH = 44;

/**
 * The one header every main screen uses: white, the title on the left, a
 * chevron back on screens that are not a tab's first, and up to two icon
 * actions. Same height and places on every screen, so nothing moves around.
 */
export const AppHeader: React.FC<Props> = ({
  title,
  subtitle,
  subtitleIcon,
  onBack,
  leading,
  actions = [],
}) => (
  <View style={[styles.bar, !onBack && styles.barNoBack]}>
    {onBack && (
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={t('common.back')}
        onPress={onBack}
        style={styles.touch}
        testID="app-header-back">
        <ArrowLeft2 color={theme.colors.text} size={ICON} />
      </TouchableOpacity>
    )}
    {leading}
    <View style={styles.titles}>
      <Text
        accessibilityRole="header"
        numberOfLines={1}
        style={subtitle ? styles.titleWithSubtitle : styles.title}>
        {title}
      </Text>
      {!!subtitle && (
        <View style={styles.subtitleRow}>
          {subtitleIcon}
          <Text numberOfLines={1} style={styles.subtitle}>
            {subtitle}
          </Text>
        </View>
      )}
    </View>
    {actions.slice(0, 2).map(action => {
      const Icon = action.icon;
      return (
        <TouchableOpacity
          key={action.label}
          accessibilityRole="button"
          accessibilityLabel={action.label}
          accessibilityState={{disabled: !!action.disabled}}
          disabled={action.disabled}
          onPress={action.onPress}
          style={[styles.touch, action.disabled && styles.disabled]}
          testID={action.testID}>
          <Icon color={theme.colors.text} size={ICON} />
        </TouchableOpacity>
      );
    })}
  </View>
);

const styles = StyleSheet.create({
  bar: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.s,
    paddingLeft: theme.spacing.xs,
    paddingRight: theme.spacing.m,
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.line,
  },
  barNoBack: {
    paddingLeft: theme.spacing.l,
  },
  touch: {
    width: TOUCH,
    height: TOUCH,
    borderRadius: theme.radii.field,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    opacity: 0.4,
  },
  titles: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    ...theme.type.title,
    color: theme.colors.ink,
  },
  titleWithSubtitle: {
    fontFamily: theme.fonts.extraBold,
    fontSize: 18,
    lineHeight: 22,
    color: theme.colors.ink,
  },
  subtitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  subtitle: {
    flexShrink: 1,
    ...theme.type.caption,
    color: theme.colors.muted,
  },
});

export default AppHeader;
