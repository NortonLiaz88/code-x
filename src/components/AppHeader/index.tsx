import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import {ArrowLeft2} from 'iconsax-react-native';

import theme from '../../styles/theme';
import {t} from '../../i18n';
import {useScreenTitle} from '../../hooks/useScreenTitle';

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
  /**
   * One short word in a small outlined box after the subtitle, such as
   * "Rascunho". A screen reader hears it once, with the title.
   */
  tag?: string;
  /** Shows a back chevron that calls this. Tab roots have none. */
  onBack?: () => void;
  /** A drawing before the title, such as Logi. Decoration only. */
  leading?: React.ReactNode;
  /** Up to two icon buttons on the right. */
  actions?: HeaderAction[];
}

const ICON = 24;
const HEADER = 'header';
// 48 dp to touch in the 44 dp of the design: the margin gives the rest back.
const TOUCH = 48;
const TOUCH_MARGIN = -2;
// From this font size on the words need all the room there is.
const VERY_LARGE = 1.5;

/**
 * The one header every main screen uses: white, the title on the left, a
 * chevron back on screens that are not a tab's first, and up to two icon
 * actions. Same height and places on every screen, so nothing moves around.
 * Each text has one line at the normal font size. With a larger one it
 * takes the lines it needs and the header grows with it, and with a very
 * large one the drawing gives the words its place.
 */
export const AppHeader: React.FC<Props> = ({
  title,
  subtitle,
  subtitleIcon,
  tag,
  onBack,
  leading,
  actions = [],
}) => {
  const {fontScale} = useWindowDimensions();
  const lines = fontScale > 1 ? undefined : 1;
  const screenTitle = useScreenTitle();
  return (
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
      {fontScale < VERY_LARGE && leading}
      <View
        ref={tag ? screenTitle : undefined}
        style={styles.titles}
        // With a tag the three are one thing to hear: "Lição, Variáveis,
        // Rascunho". Without one, nothing changes.
        accessible={!!tag}
        accessibilityRole={tag ? HEADER : undefined}
        accessibilityLabel={
          tag ? [title, subtitle, tag].filter(Boolean).join(', ') : undefined
        }>
        <Text
          ref={tag ? undefined : screenTitle}
          // The group around it is the header when there is a tag.
          accessibilityRole={tag ? undefined : HEADER}
          numberOfLines={lines}
          style={subtitle || tag ? styles.titleWithSubtitle : styles.title}>
          {title}
        </Text>
        {(!!subtitle || !!tag) && (
          <View
            style={[
              styles.subtitleRow,
              fontScale > 1 && styles.subtitleRowLarge,
            ]}>
            {subtitleIcon}
            {!!subtitle && (
              <Text numberOfLines={lines} style={styles.subtitle}>
                {subtitle}
              </Text>
            )}
            {!!tag && (
              <Text
                numberOfLines={lines}
                style={styles.tag}
                testID="app-header-tag">
                {tag}
              </Text>
            )}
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
};

const styles = StyleSheet.create({
  // Taller only when a large font needs it: a fixed height cut the title.
  bar: {
    minHeight: 64,
    paddingVertical: theme.spacing.xs,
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
    margin: TOUCH_MARGIN,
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
  // The tag goes under the subtitle when both don't fit.
  subtitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  subtitleRowLarge: {
    flexWrap: 'wrap',
    rowGap: 2,
  },
  subtitle: {
    flexShrink: 1,
    ...theme.type.caption,
    color: theme.colors.muted,
  },
  // An outline and a word, in the header's own greys: a label, not an
  // alarm. It keeps its width; a long subtitle is the one that shrinks.
  tag: {
    ...theme.type.caption,
    lineHeight: 16,
    paddingHorizontal: 6,
    borderRadius: theme.radii.small,
    borderWidth: 1,
    borderColor: theme.colors.muted,
    color: theme.colors.text,
  },
});

export default AppHeader;
