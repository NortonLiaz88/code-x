import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {ArrowRight2, Lock, TickCircle} from 'iconsax-react-native';
import Svg, {Line, Path} from 'react-native-svg';

import DefaultButton from '../../../../components/DefaultButton';
import {Logi} from '../../../../components/Logi';
import {t} from '../../../../i18n';
import theme from '../../../../styles/theme';
import {
  kindText,
  lessonCaption,
  lessonSpokenName,
  PathLesson,
} from '../../utils/path';

/**
 * What joins a lesson to its neighbour in the same section: a solid
 * green line after a finished lesson, grey dots after one that is not,
 * and nothing at the ends of a section.
 */
export type Connector = 'solid' | 'dotted' | 'none';

const RAIL_WIDTH = 40;
const LINE_WIDTH = 3;
// Taller than any row, also the current one with a large font; the rail
// cuts it to the room there is.
const DOTS_HEIGHT = 600;

const Rail: React.FC<{kind: Connector}> = ({kind}) => (
  <View style={[styles.line, kind === 'solid' && styles.lineSolid]}>
    {kind === 'dotted' && (
      <Svg width={LINE_WIDTH} height={DOTS_HEIGHT} style={styles.dots}>
        <Line
          x1={LINE_WIDTH / 2}
          y1={LINE_WIDTH / 2}
          x2={LINE_WIDTH / 2}
          y2={DOTS_HEIGHT}
          stroke={theme.colors.muted}
          strokeWidth={LINE_WIDTH}
          strokeLinecap="round"
          strokeDasharray={[0.01, 7]}
        />
      </Svg>
    )}
  </View>
);

/** A triangle pointing right: "start". */
const PlayMark: React.FC<{size: number; color: string}> = ({size, color}) => (
  <Svg width={size} height={size} viewBox="0 0 18 18">
    <Path
      d="M6 3.6v10.8L14.6 9Z"
      fill={color}
      stroke={color}
      strokeWidth={2}
      strokeLinejoin="round"
    />
  </Svg>
);

// Each state has its own shape, so none is told by colour alone: a
// filled circle with a check, a filled square with a triangle, a ring
// with a triangle, a dashed ring with a lock.
const Marker: React.FC<{status: PathLesson['status']}> = ({status}) => {
  switch (status) {
    case 'done':
      return (
        <TickCircle variant="Bold" size={32} color={theme.colors.primary} />
      );
    case 'current':
      return (
        <View style={styles.currentMark}>
          <PlayMark size={18} color={theme.colors.onPrimary} />
        </View>
      );
    case 'open':
      return (
        <View style={styles.openMark}>
          <PlayMark size={14} color={theme.colors.primary} />
        </View>
      );
    default:
      return (
        <View style={styles.lockedMark}>
          <Lock size={16} color={theme.colors.muted} />
        </View>
      );
  }
};

interface Props {
  lesson: PathLesson;
  /** The lines above and under its mark. */
  above: Connector;
  below: Connector;
  onOpen: (lesson: PathLesson) => void;
}

const hidden = {
  accessibilityElementsHidden: true,
  importantForAccessibility: 'no-hide-descendants',
} as const;

/**
 * One lesson of the path. A finished or an open one is a button that
 * opens it; the current one is a taller green card with its own button;
 * a locked one is plain text that says what opens it. A screen reader
 * hears each as one item: number, state, kind.
 */
export const LessonRow: React.FC<Props> = ({lesson, above, below, onOpen}) => {
  const {status, number} = lesson;
  const testID = `path-lesson-${number}`;
  const title = t('path.lesson', {number});
  const spoken = lessonSpokenName(lesson);
  const rail = (
    <View style={styles.rail} {...hidden}>
      <Rail kind={above} />
      <Marker status={status} />
      <Rail kind={below} />
    </View>
  );

  if (status === 'current') {
    return (
      <View style={[styles.row, styles.currentRow]} testID={testID}>
        {rail}
        <View style={styles.currentBody}>
          <View style={styles.currentTop}>
            <View
              accessible
              accessibilityLabel={spoken}
              style={styles.currentWords}
              testID={`${testID}-words`}>
              <Text style={styles.currentTag}>{t('path.current')}</Text>
              <Text style={styles.currentTitle}>{title}</Text>
              <Text style={styles.currentKind}>
                {kindText(lesson.activity.type)}
              </Text>
            </View>
            <Logi size={56} />
          </View>
          <DefaultButton
            type="PRIMARY"
            title={t('path.start', {number})}
            onPress={() => onOpen(lesson)}
            testID="path-start"
          />
        </View>
      </View>
    );
  }

  const words = (
    <View style={styles.words}>
      <Text style={[styles.title, status === 'locked' && styles.titleLocked]}>
        {title}
      </Text>
      <Text style={styles.caption}>{lessonCaption(lesson)}</Text>
    </View>
  );

  if (status === 'locked') {
    return (
      <View
        accessible
        accessibilityLabel={spoken}
        style={styles.row}
        testID={testID}>
        {rail}
        {words}
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken}
      accessibilityHint={t(
        status === 'done' ? 'path.redoHint' : 'path.openHint',
      )}
      onPress={() => onOpen(lesson)}
      testID={testID}
      style={({pressed}) => [styles.row, pressed && styles.pressed]}>
      {rail}
      {words}
      <View style={styles.chevron}>
        <ArrowRight2 size={18} color={theme.colors.muted} />
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: {
    minHeight: 60,
    flexDirection: 'row',
    gap: theme.spacing.m,
    paddingLeft: theme.spacing.m,
    paddingRight: theme.spacing.l,
  },
  pressed: {
    backgroundColor: theme.colors.ground,
  },
  currentRow: {
    backgroundColor: theme.colors.tint,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: theme.colors.tintBorder,
  },
  rail: {
    width: RAIL_WIDTH,
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  line: {
    flex: 1,
    minHeight: 6,
    width: LINE_WIDTH,
    overflow: 'hidden',
  },
  // Out of the layout, so its height never makes a row taller.
  dots: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  lineSolid: {
    backgroundColor: theme.colors.brand,
  },
  currentMark: {
    width: 40,
    height: 40,
    borderRadius: theme.radii.field,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.primary,
  },
  openMark: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surface,
  },
  lockedMark: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: theme.colors.muted,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surface,
  },
  words: {
    flex: 1,
    minWidth: 0,
    alignSelf: 'center',
    paddingVertical: theme.spacing.s,
  },
  title: {
    fontFamily: theme.fonts.bold,
    fontSize: 16,
    lineHeight: 22,
    color: theme.colors.ink,
  },
  titleLocked: {
    color: theme.colors.text,
  },
  caption: {
    ...theme.type.caption,
    color: theme.colors.muted,
  },
  chevron: {
    alignSelf: 'center',
  },
  currentBody: {
    flex: 1,
    minWidth: 0,
    gap: theme.spacing.m,
    paddingTop: 14,
    paddingBottom: theme.spacing.l,
  },
  currentTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.m,
  },
  currentWords: {
    flex: 1,
    minWidth: 0,
  },
  currentTag: {
    ...theme.type.caption,
    fontFamily: theme.fonts.extraBold,
    color: theme.colors.primary,
  },
  currentTitle: {
    ...theme.type.heading,
    color: theme.colors.ink,
  },
  currentKind: {
    ...theme.type.caption,
    color: theme.colors.text,
  },
});

export default LessonRow;
