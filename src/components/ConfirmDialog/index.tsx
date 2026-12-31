import React, {useCallback, useState} from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import {useMotion} from '../../hooks/useMotion';
import {t} from '../../i18n';
import theme from '../../styles/theme';

export interface ConfirmOptions {
  title: string;
  message: string;
  /** Named after the action ("Sair", "Apagar"), never just "OK". */
  confirmText: string;
  destructive?: boolean;
  onConfirm: () => void;
}

interface Props extends ConfirmOptions {
  visible: boolean;
  onCancel: () => void;
}

// The same looks as DefaultButton: cancel is the soft secondary button,
// the action is filled green, or red when it deletes something.

// From this font size on, "Cancelar" doesn't fit on half of the card: the
// buttons go one under the other instead of breaking the word.
const STACKED_FROM = 1.3;

/**
 * A white card floating over a dimmed screen that asks before an action.
 * It fades in (at once with Reduce motion on) and closes on Cancel, a tap
 * outside the card or the Android back button. With a large font it scrolls.
 */
export const ConfirmDialog: React.FC<Props> = ({
  visible,
  title,
  message,
  confirmText,
  destructive,
  onConfirm,
  onCancel,
}) => {
  const color = destructive ? theme.colors.danger : theme.colors.primary;
  const {fontScale} = useWindowDimensions();
  const {reduced} = useMotion();
  const stacked = fontScale >= STACKED_FROM;
  return (
    <Modal
      transparent
      statusBarTranslucent
      animationType={reduced ? 'none' : 'fade'}
      visible={visible}
      onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          accessible={false}
          onPress={onCancel}
        />
        <View style={styles.card} accessibilityViewIsModal>
          <ScrollView contentContainerStyle={styles.content}>
            <Text style={styles.title} accessibilityRole="header">
              {title}
            </Text>
            <Text style={styles.message}>{message}</Text>
            <View style={[styles.actions, stacked && styles.actionsStacked]}>
              <Pressable
                accessibilityRole="button"
                style={[styles.button, !stacked && styles.half, styles.cancel]}
                onPress={onCancel}>
                <Text style={[styles.buttonText, styles.cancelText]}>
                  {t('common.cancel')}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                style={[
                  styles.button,
                  !stacked && styles.half,
                  {backgroundColor: color},
                ]}
                onPress={onConfirm}>
                <Text style={[styles.buttonText, styles.confirmText]}>
                  {confirmText}
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

/**
 * Holds one pending question for a screen: call `confirm(...)` from a
 * handler and render `dialog` once anywhere in the screen.
 */
export function useConfirmDialog() {
  const [pending, setPending] = useState<ConfirmOptions | null>(null);
  const confirm = useCallback((options: ConfirmOptions) => {
    setPending(options);
  }, []);
  const cancel = () => setPending(null);

  const dialog = pending ? (
    <ConfirmDialog
      visible
      {...pending}
      onCancel={cancel}
      onConfirm={() => {
        setPending(null);
        pending.onConfirm();
      }}
    />
  ) : null;

  return {confirm, dialog};
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    backgroundColor: theme.colors.backdrop,
  },
  // The rest of the screen stays free for a tap outside.
  card: {
    maxHeight: '85%',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.card,
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: {width: 0, height: 4},
  },
  content: {
    padding: 24,
  },
  title: {
    fontFamily: theme.fonts.extraBold,
    fontSize: 20,
    lineHeight: 26,
    color: theme.colors.ink,
  },
  message: {
    marginTop: 12,
    ...theme.type.body,
    color: theme.colors.text,
  },
  actions: {
    flexDirection: 'row',
    marginTop: 24,
    gap: 12,
  },
  actionsStacked: {
    flexDirection: 'column',
  },
  half: {
    flex: 1,
  },
  button: {
    minHeight: 52,
    borderRadius: theme.radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  cancel: {
    backgroundColor: theme.colors.tint,
  },
  buttonText: {
    fontFamily: theme.fonts.extraBold,
    fontSize: 16,
    textAlign: 'center',
  },
  cancelText: {
    color: theme.colors.primary,
  },
  confirmText: {
    color: theme.colors.onPrimary,
  },
});
