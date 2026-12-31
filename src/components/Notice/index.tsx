import React, {useState} from 'react';
import {Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';

import {t} from '../../i18n';
import theme from '../../styles/theme';
import DefaultButton, {ButtonType} from '../DefaultButton';
import {RESTING_LOGI_HEIGHT, RestingLogi} from '../RestingLogi';

// Below this height the drawing is too small to read, and goes away.
const ART_MIN_HEIGHT = 96;
// Under the drawing: the column's gap and 8 dp more, as in the design.
const ART_MARGIN = theme.spacing.s;
const NOTICE_PADDING_BOTTOM = 64;

interface Props {
  text: string;
  action: {title: string; onPress: () => void; type?: ButtonType};
  /**
   * The testID of the notice; its drawing, words and button add `-art`,
   * `-words` and `-action` to it.
   */
  name?: string;
  /**
   * For a notice that says something failed: opens "Relatar um problema".
   * It adds a plain link under the button, always in the same place.
   */
  onReport?: () => void;
}

/**
 * What went wrong and what to do, in the centre of the screen under a
 * resting Logi: a lesson or a path that didn't load, a kind of lesson
 * the app can't show. The drawing is decoration: on a short screen or
 * with a large font it shrinks to the room left by the words and the
 * button, and goes away when there is too little. The words and the
 * button never shrink; if even they don't fit, the screen scrolls.
 */
export const Notice: React.FC<Props> = ({
  text,
  action,
  name = 'notice',
  onReport,
}) => {
  const [room, setRoom] = useState<number | null>(null);
  const [words, setWords] = useState<number | null>(null);
  const artHeight =
    room === null || words === null
      ? RESTING_LOGI_HEIGHT
      : Math.min(
          RESTING_LOGI_HEIGHT,
          Math.floor(
            room -
              theme.spacing.xl -
              NOTICE_PADDING_BOTTOM -
              words -
              theme.spacing.l -
              ART_MARGIN,
          ),
        );

  return (
    <View
      style={styles.room}
      onLayout={event => setRoom(event.nativeEvent.layout.height)}
      testID={name}>
      <ScrollView contentContainerStyle={styles.notice}>
        {artHeight >= ART_MIN_HEIGHT && (
          <View style={styles.art}>
            <RestingLogi height={artHeight} testID={`${name}-art`} />
          </View>
        )}
        <View
          style={styles.words}
          onLayout={event => setWords(event.nativeEvent.layout.height)}
          testID={`${name}-words`}>
          <Text style={styles.text}>{text}</Text>
          <DefaultButton
            type={action.type ?? 'SECONDARY'}
            title={action.title}
            onPress={action.onPress}
            style={styles.button}
            testID={`${name}-action`}
          />
          {onReport && (
            <Pressable
              accessibilityRole="button"
              onPress={onReport}
              style={styles.report}
              testID={`${name}-report`}>
              <Text style={styles.reportText}>{t('report.title')}</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  room: {
    flex: 1,
  },
  notice: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.l,
    padding: theme.spacing.xl,
    paddingBottom: NOTICE_PADDING_BOTTOM,
  },
  art: {
    marginBottom: ART_MARGIN,
  },
  words: {
    alignSelf: 'stretch',
    alignItems: 'center',
    gap: theme.spacing.l,
  },
  text: {
    ...theme.type.body,
    color: theme.colors.text,
    textAlign: 'center',
  },
  button: {
    width: 'auto',
    alignSelf: 'center',
  },
  // A link, quieter than the button: trying again comes first.
  report: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.l,
  },
  reportText: {
    fontFamily: theme.fonts.bold,
    fontSize: 16,
    lineHeight: 24,
    color: theme.colors.primary,
    textAlign: 'center',
    textDecorationLine: 'underline',
  },
});

export default Notice;
