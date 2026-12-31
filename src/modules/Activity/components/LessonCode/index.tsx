import React from 'react';
import {ScrollView, StyleSheet, Text, View} from 'react-native';

import {t} from '../../../../i18n';
import {codeColors, codeText} from '../../../../styles/code';
import theme from '../../../../styles/theme';
import {splitAtGaps} from '../../utils/lesson-code';

interface Props {
  code: string;
  /** What a screen reader calls it. "Código da lição" when left out. */
  label?: string;
}

// What stands for a gap on screen: the same width in every lesson.
const GAP_MARK = '\u00A0____\u00A0';

/**
 * The code of a lesson, in the chat's code style. Lines never wrap: long
 * ones scroll sideways. Each gap is a light box with a line in it, and a
 * screen reader hears "espaço para completar" in its place.
 */
export const LessonCode: React.FC<Props> = ({code, label}) => {
  const pieces = splitAtGaps(code);
  return (
    <View style={styles.card}>
      <ScrollView horizontal contentContainerStyle={styles.content}>
        <Text
          accessible
          accessibilityLabel={`${label ?? t('lesson.code')}. ${pieces.join(
            ` ${t('lesson.gap')} `,
          )}`}
          style={styles.code}
          testID="lesson-code">
          {pieces.map((piece, index) => (
            <React.Fragment key={index}>
              {index > 0 && <Text style={styles.gap}>{GAP_MARK}</Text>}
              {piece}
            </React.Fragment>
          ))}
        </Text>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: theme.radii.field,
    backgroundColor: codeColors.card,
    overflow: 'hidden',
  },
  content: {
    padding: theme.spacing.m,
  },
  code: codeText,
  // Dark on light, the reverse of the code around it: 12:1.
  gap: {
    backgroundColor: codeColors.text,
    color: codeColors.card,
  },
});
