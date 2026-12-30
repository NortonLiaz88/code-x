import React from 'react';
import {
  AccessibilityInfo,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {feedback} from '../../../../hooks/useFeedback';
import {t} from '../../../../i18n';
import ptBR from '../../../../i18n/pt-BR';
import theme from '../../../../styles/theme';
import {BankWord, joinWords} from '../../utils/word-bank';

type SymbolName = keyof typeof ptBR.lesson.symbols;

// Words made only of symbols, which screen readers skip or read badly.
const SYMBOLS: Record<string, SymbolName> = {
  '=': 'assign',
  '==': 'equal',
  '!=': 'notEqual',
  '<': 'less',
  '>': 'greater',
  '<=': 'lessOrEqual',
  '>=': 'greaterOrEqual',
  '+': 'plus',
  '-': 'minus',
  '*': 'asterisk',
  '**': 'doubleAsterisk',
  '/': 'slash',
  '%': 'percent',
  ':': 'colon',
  ';': 'semicolon',
  ',': 'comma',
};

/** A word as a screen reader says it. */
export const spokenWord = (text: string) => {
  const symbol = SYMBOLS[text];
  return symbol ? t(`lesson.symbols.${symbol}`) : text;
};

const spokenAnswer = (words: BankWord[]) =>
  words.map(word => spokenWord(word.text)).join(' ');

interface Props {
  words: BankWord[];
  /** Ids of the words in the answer, in order. */
  placed: number[];
  onChange: (placed: number[]) => void;
  /** While the answer is being sent, and after a right one. */
  locked?: boolean;
}

/**
 * Builds an answer out of words by tapping. A word in the list goes to
 * the end of the answer; a word in the answer goes back. Nothing is
 * dragged, so it works the same by touch, with a switch or with a screen
 * reader, which hears each move.
 *
 * A word that was used stays in its place in the list as a dashed, empty
 * outline: the list never rearranges itself.
 */
export const WordBank: React.FC<Props> = ({
  words,
  placed,
  onChange,
  locked,
}) => {
  const byId = new Map(words.map(word => [word.id, word]));
  const answer = placed
    .map(id => byId.get(id))
    .filter((word): word is BankWord => !!word);
  const used = new Set(placed);

  const place = (word: BankWord) => {
    const next = [...answer, word];
    feedback('selected');
    onChange(next.map(item => item.id));
    AccessibilityInfo.announceForAccessibility(
      t('lesson.completion.placed', {
        word: spokenWord(word.text),
        answer: spokenAnswer(next),
      }),
    );
  };

  const takeBack = (word: BankWord) => {
    const next = answer.filter(item => item.id !== word.id);
    feedback('selected');
    onChange(next.map(item => item.id));
    AccessibilityInfo.announceForAccessibility(
      next.length
        ? t('lesson.completion.returned', {
            word: spokenWord(word.text),
            answer: spokenAnswer(next),
          })
        : t('lesson.completion.returnedEmpty', {word: spokenWord(word.text)}),
    );
  };

  const clear = () => {
    feedback('selected');
    onChange([]);
    AccessibilityInfo.announceForAccessibility(t('lesson.completion.cleared'));
  };

  return (
    <View style={styles.wrapper}>
      <View style={styles.headingRow}>
        <Text style={styles.heading} accessibilityRole="header">
          {t('lesson.completion.answer')}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('lesson.completion.clear')}
          accessibilityState={{disabled: !answer.length || !!locked}}
          disabled={!answer.length || locked}
          onPress={clear}
          testID="lesson-clear"
          style={styles.clear}>
          <Text
            style={[
              styles.clearText,
              (!answer.length || locked) && styles.clearTextDisabled,
            ]}>
            {t('lesson.completion.clear')}
          </Text>
        </Pressable>
      </View>

      <View style={styles.answer} testID="lesson-answer">
        {answer.map((word, index) => (
          <Pressable
            key={word.id}
            accessibilityRole="button"
            accessibilityLabel={t('lesson.completion.placedLabel', {
              word: spokenWord(word.text),
              position: index + 1,
              total: answer.length,
            })}
            accessibilityHint={t('lesson.completion.returnHint')}
            accessibilityState={{disabled: !!locked}}
            disabled={locked}
            onPress={() => takeBack(word)}
            testID={`lesson-placed-${word.id}`}
            style={({pressed}) => [
              styles.word,
              styles.wordPlaced,
              pressed && styles.pressed,
            ]}>
            <Text style={styles.wordText}>{word.text}</Text>
          </Pressable>
        ))}
        {/* Where the next word goes. Words only: the list below acts. */}
        {answer.length < words.length && !locked && (
          <View
            accessible
            accessibilityLabel={
              answer.length
                ? t('lesson.completion.next')
                : `${t('lesson.completion.empty')} ${t(
                    'lesson.completion.next',
                  )}`
            }
            style={[
              styles.word,
              styles.slot,
              !answer.length && styles.slotWide,
            ]}
            testID="lesson-next-slot">
            {!answer.length && (
              <Text style={styles.slotText}>
                {t('lesson.completion.empty')}
              </Text>
            )}
          </View>
        )}
      </View>

      <Text style={styles.heading} accessibilityRole="header">
        {t('lesson.completion.bank')}
      </Text>
      <View style={styles.bank}>
        {words.map(word => {
          const taken = used.has(word.id);
          const disabled = taken || !!locked;
          return (
            <Pressable
              key={word.id}
              accessibilityRole="button"
              accessibilityLabel={
                taken
                  ? t('lesson.completion.usedLabel', {
                      word: spokenWord(word.text),
                    })
                  : spokenWord(word.text)
              }
              accessibilityHint={
                taken ? undefined : t('lesson.completion.placeHint')
              }
              accessibilityState={{disabled}}
              disabled={disabled}
              onPress={() => place(word)}
              testID={`lesson-word-${word.id}`}
              style={({pressed}) => [
                styles.word,
                taken && styles.wordTaken,
                pressed && styles.pressed,
              ]}>
              <Text style={[styles.wordText, taken && styles.wordTextTaken]}>
                {word.text}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

/** The answer to send: the placed words in order, or null when empty. */
export const wordsResponse = (words: BankWord[], placed: number[]) => {
  const byId = new Map(words.map(word => [word.id, word]));
  const answer = placed
    .map(id => byId.get(id))
    .filter((word): word is BankWord => !!word);
  return answer.length ? joinWords(answer) : null;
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
  clear: {
    minHeight: 48,
    minWidth: 48,
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.s,
  },
  clearText: {
    ...theme.type.label,
    color: theme.colors.primary,
  },
  clearTextDisabled: {
    color: theme.colors.muted,
  },
  answer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.s,
    minHeight: 48 + 2 * theme.spacing.m,
    padding: theme.spacing.m,
    marginBottom: theme.spacing.s,
    borderRadius: theme.radii.card,
    borderWidth: 1,
    borderColor: theme.colors.lineStrong,
    backgroundColor: theme.colors.surface,
  },
  bank: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.s,
  },
  // 48 dp at least, and as wide as the row at most: a long piece of code
  // wraps inside its box instead of leaving the screen.
  word: {
    minHeight: 48,
    minWidth: 48,
    maxWidth: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.s,
    paddingHorizontal: theme.spacing.m,
    borderRadius: theme.radii.field,
    borderWidth: 2,
    borderColor: theme.colors.lineStrong,
    backgroundColor: theme.colors.surface,
  },
  wordPlaced: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.tint,
  },
  wordTaken: {
    borderStyle: 'dashed',
    borderColor: theme.colors.muted,
    backgroundColor: 'transparent',
  },
  pressed: {
    backgroundColor: theme.colors.ground,
  },
  wordText: {
    fontFamily: 'monospace',
    fontSize: 15,
    lineHeight: 22,
    color: theme.colors.ink,
  },
  wordTextTaken: {
    color: theme.colors.muted,
  },
  slot: {
    borderStyle: 'dashed',
    borderColor: theme.colors.muted,
    backgroundColor: 'transparent',
  },
  slotWide: {
    flexGrow: 1,
    alignItems: 'flex-start',
  },
  slotText: {
    ...theme.type.body,
    color: theme.colors.muted,
  },
});
