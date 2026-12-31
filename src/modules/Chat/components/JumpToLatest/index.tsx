import React from 'react';
import {StyleSheet} from 'react-native';
import {ArrowDown} from 'iconsax-react-native';

import theme from '../../../../styles/theme';
import {Fade} from '../../../../components/Fade';
import {t} from '../../../../i18n';
import {Touchable} from '../../../../components/Touchable';

interface Props {
  visible: boolean;
  onPress: () => void;
}

/**
 * Shown when a new message arrives while the student is reading further up.
 * It fades in and rises, and fades out the same way.
 */
// Memoized: it sits in the chat screen, which renders on every keystroke.
export const JumpToLatest = React.memo(({visible, onPress}: Props) => (
  <Fade visible={visible} style={styles.wrapper}>
    <Touchable
      accessibilityRole="button"
      accessibilityLabel={t('chat.jumpToLatest')}
      onPress={onPress}
      style={styles.button}>
      <ArrowDown color="#fff" size={24} />
    </Touchable>
  </Fade>
));

/** True when the list is scrolled to (or within 80 px of) its end. */
export const isNearBottom = ({
  contentOffset,
  contentSize,
  layoutMeasurement,
}: {
  contentOffset: {y: number};
  contentSize: {height: number};
  layoutMeasurement: {height: number};
}) => contentSize.height - (contentOffset.y + layoutMeasurement.height) < 80;

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    right: 16,
    bottom: 12,
  },
  button: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.primary,
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 4,
    shadowOffset: {width: 0, height: 2},
  },
});
