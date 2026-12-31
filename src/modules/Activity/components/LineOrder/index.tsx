import React, {useEffect, useRef, useState} from 'react';
import {
  AccessibilityInfo,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import {ArrowDown2, ArrowUp2} from 'iconsax-react-native';

import {feedback} from '../../../../hooks/useFeedback';
import {t} from '../../../../i18n';
import {codeText} from '../../../../styles/code';
import theme from '../../../../styles/theme';
import {CodeLine, moveLine, spokenCodeLine} from '../../utils/code-ordering';

const BUTTON = 48;
const ROW_BORDER = 2;
const ROW_PADDING = 2;
const ROW_PADDING_LEFT = theme.spacing.m;
const NUMBER_WIDTH = 18;
// A monospace character is a little over 0.6 em wide. Rounded up, so a line
// that only just fits doesn't break.
const CHARACTER = codeText.fontSize * 0.61;
// With the buttons under the code there is little room: a step of
// indentation is drawn two characters wide, and the deepest line's
// indentation takes this share of the row at most.
const STACKED_INDENT = 2;
const INDENT_MAX_SHARE = 1 / 3;
const ROW_MIN_HEIGHT = 56;

// The room for the code in a row, with the buttons beside it or under it.
const codeRoom = (width: number, fontScale: number, beside: boolean) =>
  width -
  2 * theme.spacing.l -
  2 * ROW_BORDER -
  ROW_PADDING_LEFT -
  ROW_PADDING -
  NUMBER_WIDTH * fontScale -
  theme.spacing.xs -
  (beside ? 2 * (BUTTON + theme.spacing.xs) : theme.spacing.s);

/**
 * Whether every line fits on one line of text with the two buttons beside
 * it. When one doesn't, as on a 320 dp screen or with the font at 200 %,
 * the buttons of every row go under its code, which then has the whole
 * row and wraps if it still has to. No line is ever cut.
 */
export const fitBesideButtons = (
  lines: CodeLine[],
  width: number,
  fontScale: number,
) => {
  const longest = Math.max(
    0,
    ...lines.map(line => line.indent + line.text.length),
  );
  return longest * CHARACTER * fontScale <= codeRoom(width, fontScale, true);
};

interface Props {
  lines: CodeLine[];
  /** The ids of the lines, in the order of the answer. */
  order: number[];
  onChange: (order: number[]) => void;
  /** While the answer is being sent, and once it is final. */
  locked?: boolean;
  /** The answer is right or was shown: every line is marked as placed. */
  final?: boolean;
  /** True while a message about the answer is on screen: no line is marked. */
  quiet?: boolean;
}

type Direction = 'up' | 'down';
const UP: Direction = 'up';
const DOWN: Direction = 'down';

interface Move {
  /** The id of the line that moved. */
  line: number;
  /** Which of its buttons was pressed. */
  direction: Direction;
  /** What a screen reader hears about it. */
  spoken: string;
}

/**
 * Puts lines of code in order with two buttons a line, up and down.
 * Nothing is dragged, so it works the same by touch, with a switch or
 * with a screen reader.
 *
 * A row belongs to a position, not to a line: on a move the two rows
 * trade their code and stay where they are. The button under the finger
 * doesn't jump, and a screen reader's focus is never on a view that went
 * away. The line that moved is marked with a border, a ground and the
 * words "Linha movida", which have their room in every row so that no
 * row changes size, and a screen reader hears where the line went. Its
 * focus is then sent to the same button of the line in its new row, so
 * pressing again moves the same line again. Where that isn't possible
 * the focus stays on the button that was pressed.
 */
export const LineOrder: React.FC<Props> = ({
  lines,
  order,
  onChange,
  locked,
  final,
  quiet,
}) => {
  const {width, fontScale} = useWindowDimensions();
  const beside = fitBesideButtons(lines, width, fontScale);
  const [moved, setMoved] = useState<Move | null>(null);
  const buttons = useRef(new Map<string, React.ComponentRef<typeof View>>());
  const total = order.length;

  // After the rows have their new code, so the button named is the one
  // that gets the focus.
  useEffect(() => {
    if (!moved) {
      return;
    }
    const button = buttons.current.get(
      `${order.indexOf(moved.line)}-${moved.direction}`,
    );
    if (button) {
      AccessibilityInfo.sendAccessibilityEvent?.(button, 'focus');
    }
    AccessibilityInfo.announceForAccessibility(moved.spoken);
    // Once for each move, and not when the order changes for another reason.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moved]);

  const move = (from: number, direction: Direction) => {
    const to = from + (direction === 'up' ? -1 : 1);
    const next = moveLine(order, from, direction === 'up' ? -1 : 1);
    if (next === order) {
      return;
    }
    feedback('selected');
    onChange(next);
    setMoved({
      line: order[from]!,
      direction,
      spoken: t('lesson.ordering.moved', {position: to + 1, total}),
    });
  };

  const atStart = order.every((id, index) => id === index);
  const reset = () => {
    feedback('selected');
    onChange(lines.map(line => line.id));
    setMoved(null);
    AccessibilityInfo.announceForAccessibility(t('lesson.ordering.wasReset'));
  };

  const room = codeRoom(width, fontScale, beside);
  const character = CHARACTER * fontScale;
  const indentOf = (line: CodeLine) =>
    (beside ? line.indent : line.level * STACKED_INDENT) * character;
  const deepest = Math.max(0, ...lines.map(indentOf));
  const indentScale = beside
    ? 1
    : Math.min(1, (room * INDENT_MAX_SHARE) / (deepest || 1));
  const movedLine = !quiet && !final ? moved?.line : undefined;
  // Room for the code and the words under it, so marking a row doesn't
  // make it taller.
  const besideHeight = Math.max(
    ROW_MIN_HEIGHT,
    2 * (ROW_BORDER + ROW_PADDING) +
      (codeText.lineHeight + theme.type.caption.lineHeight) * fontScale,
  );

  // Spoken when the line moves, so a screen reader skips them here.
  const movedWords = (
    <Text
      style={styles.moved}
      accessibilityElementsHidden
      importantForAccessibility="no"
      testID="lesson-line-moved">
      {t('lesson.ordering.movedMark')}
    </Text>
  );

  return (
    <View style={styles.wrapper}>
      <View style={styles.headingRow}>
        <Text style={styles.heading} accessibilityRole="header">
          {t('lesson.ordering.answer')}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('lesson.ordering.reset')}
          accessibilityState={{disabled: atStart || !!locked}}
          disabled={atStart || locked}
          onPress={reset}
          testID="lesson-reset"
          style={styles.reset}>
          <Text
            style={[
              styles.resetText,
              (atStart || locked) && styles.resetTextDisabled,
            ]}>
            {t('lesson.ordering.reset')}
          </Text>
        </Pressable>
      </View>

      <View
        accessibilityLabel={t('lesson.ordering.list')}
        style={styles.list}
        testID="lesson-lines">
        {order.map((id, index) => {
          const line = lines[id]!;
          const spoken = spokenCodeLine(line);
          const position = index + 1;
          const isMoved = movedLine === id;
          const marked = final || isMoved;
          const arrow = (direction: Direction) => {
            const off =
              !!locked ||
              (direction === 'up' ? index === 0 : position === total);
            const Icon = direction === 'up' ? ArrowUp2 : ArrowDown2;
            return (
              <Pressable
                ref={node => {
                  const key = `${index}-${direction}`;
                  if (node) {
                    buttons.current.set(key, node);
                  } else {
                    buttons.current.delete(key);
                  }
                }}
                accessibilityRole="button"
                accessibilityLabel={t(`lesson.ordering.${direction}`, {
                  position,
                  line: spoken,
                })}
                accessibilityState={{disabled: off}}
                disabled={off}
                onPress={() => move(index, direction)}
                testID={`lesson-line-${position}-${direction}`}
                style={({pressed}) => [
                  styles.arrow,
                  pressed && styles.arrowPressed,
                ]}>
                <View style={off && styles.arrowOff}>
                  <Icon
                    size={24}
                    color={off ? theme.colors.muted : theme.colors.primary}
                  />
                </View>
              </Pressable>
            );
          };
          return (
            // Keyed by its place: see the note above about moving.
            <View
              key={index}
              style={[
                styles.row,
                beside
                  ? [styles.rowBeside, {minHeight: besideHeight}]
                  : styles.rowStacked,
                marked && styles.rowMarked,
              ]}
              testID={`lesson-line-${position}`}>
              <View style={styles.line}>
                <Text
                  style={[styles.number, {minWidth: NUMBER_WIDTH * fontScale}]}
                  accessibilityElementsHidden
                  importantForAccessibility="no">
                  {position}
                </Text>
                <View style={styles.words}>
                  <Text
                    accessible
                    accessibilityLabel={t('lesson.ordering.line', {
                      position,
                      total,
                      line: spoken,
                    })}
                    style={[
                      styles.code,
                      {paddingLeft: indentOf(line) * indentScale},
                    ]}
                    testID={`lesson-line-${position}-code`}>
                    {line.text}
                  </Text>
                  {beside && isMoved && movedWords}
                </View>
              </View>
              <View style={styles.arrows}>
                {!beside && (
                  <View style={styles.underCode}>{isMoved && movedWords}</View>
                )}
                {arrow(UP)}
                {arrow(DOWN)}
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    gap: theme.spacing.s,
  },
  headingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    columnGap: theme.spacing.m,
  },
  heading: {
    ...theme.type.label,
    fontFamily: theme.fonts.extraBold,
    color: theme.colors.muted,
  },
  reset: {
    minHeight: 48,
    minWidth: 48,
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.s,
  },
  resetText: {
    ...theme.type.label,
    color: theme.colors.primary,
  },
  resetTextDisabled: {
    color: theme.colors.muted,
  },
  list: {
    gap: theme.spacing.s,
  },
  // The border is as thick marked or not, so marking a row moves nothing.
  row: {
    minHeight: ROW_MIN_HEIGHT,
    paddingVertical: ROW_PADDING,
    paddingRight: ROW_PADDING,
    paddingLeft: ROW_PADDING_LEFT,
    borderRadius: theme.radii.field,
    borderWidth: ROW_BORDER,
    borderColor: theme.colors.lineStrong,
    backgroundColor: theme.colors.surface,
  },
  rowBeside: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  rowStacked: {
    paddingTop: theme.spacing.s,
    paddingRight: ROW_PADDING,
  },
  rowMarked: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.tint,
  },
  line: {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
    flexDirection: 'row',
    gap: theme.spacing.xs,
  },
  number: {
    ...theme.type.caption,
    fontFamily: theme.fonts.bold,
    // On the code's line height, so they share a baseline.
    lineHeight: codeText.lineHeight,
    color: theme.colors.muted,
  },
  words: {
    flex: 1,
    minWidth: 0,
  },
  code: {
    ...codeText,
    color: theme.colors.ink,
  },
  // 8:1 on the marked row's ground.
  moved: {
    ...theme.type.caption,
    color: theme.colors.text,
  },
  arrows: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: theme.spacing.xs,
  },
  // Beside the buttons when they are under the code.
  underCode: {
    flex: 1,
    minWidth: 0,
    paddingLeft: theme.spacing.s,
  },
  arrow: {
    width: BUTTON,
    height: BUTTON,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radii.field,
  },
  arrowPressed: {
    backgroundColor: theme.colors.ground,
  },
  // A button that can't be used stays in its place, faint.
  arrowOff: {
    opacity: 0.35,
  },
});
