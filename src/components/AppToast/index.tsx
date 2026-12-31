import React, {useEffect, useState} from 'react';
import {
  AccessibilityInfo,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import {DoneMark} from '../DoneMark';
import {Fade} from '../Fade';
import theme from '../../styles/theme';
import {announce} from '../../utils/screenReader';
import {onToast, ToastMessage} from '../../utils/toast';

// Time to notice it, and then to read it slowly: ten characters a second.
const NOTICE_MS = 2000;
const READ_MS_PER_CHARACTER = 100;
const MIN_MS = 4000;

const sentences = ({title, message}: ToastMessage) =>
  [title, message]
    .filter((text): text is string => !!text)
    .map(text => (/[.!?…]$/.test(text) ? text : `${text}.`))
    .join(' ');

/** How long a toast stays: long enough to be read, whatever its length. */
export const toastTime = (toast: ToastMessage) =>
  Math.max(MIN_MS, NOTICE_MS + sentences(toast).length * READ_MS_PER_CHARACTER);

interface CardProps extends ToastMessage {
  onPress: () => void;
}

/**
 * The card of a toast: a stripe, red or green, and one or two texts that
 * grow with the font and are never cut. A tap closes it, since it lies
 * over the header.
 */
export const ToastCard: React.FC<CardProps> = ({onPress, ...toast}) => (
  <TouchableOpacity
    activeOpacity={1}
    accessibilityRole="alert"
    accessibilityLabel={sentences(toast)}
    onPress={onPress}
    style={[
      styles.card,
      toast.type === 'error' ? styles.error : styles.success,
    ]}
    testID="toast">
    {toast.type === 'success' && (
      <View style={styles.icon}>
        <DoneMark size={28} />
      </View>
    )}
    <View style={styles.words}>
      <Text style={styles.title}>{toast.title}</Text>
      {!!toast.message && <Text style={styles.message}>{toast.message}</Text>}
    </View>
  </TouchableOpacity>
);

/**
 * Rendered once, last in the tree, so toasts show above every screen. A
 * toast fades in and out like everything else (at once with Reduce motion
 * on), a screen reader hears it once, and it stays at least as long as
 * Android's "time to take action" setting asks.
 */
export default function AppToast() {
  // A new object for each showToast(), so the same words show again.
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(
    () =>
      onToast(next => {
        setToast({...next});
        setVisible(true);
      }),
    [],
  );

  useEffect(() => {
    if (!toast) {
      return;
    }
    announce(sentences(toast));
    const time = toastTime(toast);
    let timer = setTimeout(() => setVisible(false), time);
    const start = Date.now();
    let active = true;
    // Android answers with the longer of the two times.
    AccessibilityInfo.getRecommendedTimeoutMillis(time)
      .then(asked => {
        if (active && asked > time) {
          clearTimeout(timer);
          timer = setTimeout(
            () => setVisible(false),
            asked - (Date.now() - start),
          );
        }
      })
      .catch(() => {});
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [toast]);

  return (
    <View pointerEvents="box-none" style={styles.place}>
      <Fade visible={visible} style={styles.width}>
        {toast && <ToastCard {...toast} onPress={() => setVisible(false)} />}
      </Fade>
    </View>
  );
}

const styles = StyleSheet.create({
  place: {
    position: 'absolute',
    top: 40,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  // Narrower only where the screen is, as with a large display size.
  width: {
    width: 340,
    maxWidth: '100%',
  },
  card: {
    flexDirection: 'row',
    minHeight: 60,
    paddingVertical: 10,
    borderRadius: 6,
    borderLeftWidth: 5,
    backgroundColor: theme.colors.surface,
    elevation: 2,
    shadowOffset: {width: 0, height: 0},
    shadowOpacity: 0.1,
    shadowRadius: 6,
  },
  error: {
    borderLeftColor: theme.colors.danger,
  },
  success: {
    borderLeftColor: theme.colors.primary,
  },
  icon: {
    justifyContent: 'center',
    paddingLeft: 12,
  },
  words: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 25,
  },
  title: {
    fontFamily: theme.fonts.extraBold,
    fontSize: 15,
    fontWeight: 'bold',
    marginBottom: 2,
    color: theme.colors.ink,
  },
  message: {
    fontFamily: theme.fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: theme.colors.text,
  },
});
