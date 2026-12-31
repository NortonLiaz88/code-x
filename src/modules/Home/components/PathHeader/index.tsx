import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import {useScreenTitle} from '../../../../hooks/useScreenTitle';
import {t} from '../../../../i18n';
import theme from '../../../../styles/theme';

// The header's texts, from the design: an 18 sp extra bold title over a
// 13 sp line, and a 15 sp extra bold button with 16 dp at each side. In
// Nunito a character is about half an em wide, a little more in a title.
const TITLE_EM = 18 * 0.56;
const SUBTITLE_EM = 13 * 0.5;
const BUTTON_EM = 15 * 0.52;
const BUTTON_PADDING = theme.spacing.l;
const GAP = theme.spacing.s;
const PADDING_LEFT = theme.spacing.l;
const PADDING_RIGHT = theme.spacing.m;

/**
 * Whether the button fits beside the titles, each on one line. It does
 * from 320 dp up with the system font size; with a large font it goes
 * under them instead of squeezing the course's name.
 */
export const fitsBesideTitle = (
  titles: (string | undefined)[],
  button: string,
  width: number,
  fontScale: number,
) => {
  const [title = '', subtitle = ''] = titles;
  const words = Math.max(
    title.length * TITLE_EM,
    subtitle.length * SUBTITLE_EM,
  );
  return (
    (words + button.length * BUTTON_EM) * fontScale +
      2 * BUTTON_PADDING +
      GAP +
      PADDING_LEFT +
      PADDING_RIGHT <=
    width
  );
};

interface Props {
  /** The course's language, or the tab's name while there is no course. */
  title: string;
  /** The course's level. */
  subtitle?: string;
  /** Opens "Trocar de curso". Left out while there is nothing to change. */
  onChangeCourse?: () => void;
}

/**
 * The header of the learning path: the course on the left and "Trocar de
 * curso" in words on the right, where AppHeader only has room for icons.
 * Same ground, line and height as AppHeader, so the tabs look alike.
 */
export const PathHeader: React.FC<Props> = ({
  title,
  subtitle,
  onChangeCourse,
}) => {
  const {width, fontScale} = useWindowDimensions();
  const screenTitle = useScreenTitle();
  const button = t('path.changeCourse');
  const beside =
    !onChangeCourse ||
    fitsBesideTitle([title, subtitle], button, width, fontScale);

  return (
    <View
      style={[styles.bar, !beside && styles.barStacked]}
      testID="path-header">
      <View style={beside ? styles.titles : styles.titlesStacked}>
        <Text
          ref={screenTitle}
          accessibilityRole="header"
          style={subtitle ? styles.titleWithSubtitle : styles.title}>
          {title}
        </Text>
        {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      </View>
      {onChangeCourse && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={button}
          onPress={onChangeCourse}
          testID="path-change-course"
          style={({pressed}) => [styles.button, pressed && styles.pressed]}>
          <Text style={styles.buttonText}>{button}</Text>
        </Pressable>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: GAP,
    paddingLeft: PADDING_LEFT,
    paddingRight: PADDING_RIGHT,
    paddingVertical: theme.spacing.s,
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.line,
  },
  // The button under the titles, at the left like them.
  barStacked: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    paddingVertical: theme.spacing.m,
  },
  titles: {
    flex: 1,
    minWidth: 0,
  },
  titlesStacked: {
    alignSelf: 'stretch',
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
  subtitle: {
    ...theme.type.caption,
    color: theme.colors.muted,
  },
  button: {
    minHeight: 48,
    minWidth: 64,
    flexShrink: 0,
    maxWidth: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: BUTTON_PADDING,
    paddingVertical: theme.spacing.s,
    borderRadius: 24,
    backgroundColor: theme.colors.tint,
  },
  pressed: {
    opacity: 0.7,
  },
  buttonText: {
    fontFamily: theme.fonts.extraBold,
    fontSize: 15,
    lineHeight: 20,
    color: theme.colors.primary,
    textAlign: 'center',
  },
});

export default PathHeader;
