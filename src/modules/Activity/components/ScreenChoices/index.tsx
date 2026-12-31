import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import {feedback} from '../../../../hooks/useFeedback';
import {t} from '../../../../i18n';
import {codeText} from '../../../../styles/code';
import theme from '../../../../styles/theme';
import {spokenOutput} from '../../utils/spoken-code';
import {ChoiceProps} from '../ChoiceList';
import {ChoiceMark} from '../ChoiceMark';

const CARD_PADDING = theme.spacing.m;
const SCREEN_PADDING = 10;
// A monospace character is a little over 0.6 em wide. Rounded up, so a line
// that only just fits doesn't break.
const CHARACTER = codeText.fontSize * 0.61;

/**
 * Whether two of these screens fit side by side with no line of output
 * wrapping: a broken line would look like two lines of output.
 */
export const fitTwoColumns = (
  outputs: string[],
  width: number,
  fontScale: number,
) => {
  const card = (width - 2 * theme.spacing.l - theme.spacing.m) / 2;
  // Each side has the card's line and padding, and the screen's.
  const room = card - 2 * (1 + CARD_PADDING) - 2 * (1 + SCREEN_PADDING);
  const longest = Math.max(
    0,
    ...outputs.flatMap(output => output.split('\n')).map(line => line.length),
  );
  return longest * CHARACTER * fontScale <= room;
};

/**
 * The options of "What does this code show?": each is a small screen with
 * what a program could print, line breaks kept. Two in a row, or one when
 * a line doesn't fit. The chosen one shows as in ChoiceList, and a screen
 * reader hears its lines one by one: "Tela com: passou, depois fim".
 */
export const ScreenChoices: React.FC<ChoiceProps> = ({
  options,
  selected,
  onSelect,
  locked,
}) => {
  const {width, fontScale} = useWindowDimensions();
  const perRow = fitTwoColumns(
    options.map(option => option.text),
    width,
    fontScale,
  )
    ? 2
    : 1;
  const rows = options
    .filter((_, index) => index % perRow === 0)
    .map((_, row) => options.slice(row * perRow, (row + 1) * perRow));

  return (
    <View accessibilityRole="radiogroup" style={styles.list}>
      {rows.map(row => (
        <View key={row[0]!.key} style={styles.row}>
          {row.map(option => {
            const checked = option.key === selected;
            return (
              <Pressable
                key={option.key}
                accessibilityRole="radio"
                accessibilityLabel={t('lesson.output.option', {
                  output: spokenOutput(option.text),
                })}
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
                <View style={styles.screen}>
                  <Text style={styles.output}>{option.text}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  list: {
    gap: theme.spacing.m,
  },
  // Both cards of a row are as tall as the taller one.
  row: {
    flexDirection: 'row',
    gap: theme.spacing.m,
  },
  card: {
    flex: 1,
    minWidth: 0,
    minHeight: 104,
    gap: theme.spacing.s,
    // The chosen card has a thicker line and one less of padding, so
    // choosing it doesn't move the text.
    padding: CARD_PADDING,
    borderRadius: theme.radii.card,
    borderWidth: 1,
    borderColor: theme.colors.lineStrong,
    backgroundColor: theme.colors.surface,
  },
  cardChecked: {
    padding: CARD_PADDING - 1,
    borderWidth: 2,
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.tint,
  },
  pressed: {
    backgroundColor: theme.colors.ground,
  },
  screen: {
    flexGrow: 1,
    paddingVertical: theme.spacing.s,
    paddingHorizontal: SCREEN_PADDING,
    borderRadius: theme.radii.small,
    borderWidth: 1,
    borderColor: theme.colors.lineStrong,
    backgroundColor: theme.colors.surface,
  },
  output: {
    ...codeText,
    color: theme.colors.ink,
  },
});
