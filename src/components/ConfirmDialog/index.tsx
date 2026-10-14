import React, {useCallback, useState} from 'react';
import {Modal, Pressable, StyleSheet, Text, View} from 'react-native';
import {t} from '../../i18n';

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

// Text colours meet WCAG AA (4.5:1) on their background, like DefaultButton.
const GREEN = '#2E7D32';
const RED = '#B3261E';

/**
 * A white card floating over a dimmed screen that asks before an action.
 * It fades in (no slide or bounce) and closes on Cancel, a tap outside the
 * card or the Android back button.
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
  const color = destructive ? RED : GREEN;
  return (
    <Modal
      transparent
      statusBarTranslucent
      animationType="fade"
      visible={visible}
      onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          accessible={false}
          onPress={onCancel}
        />
        <View style={styles.card} accessibilityViewIsModal>
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
          <Text style={styles.message}>{message}</Text>
          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              style={[styles.button, styles.cancel]}
              onPress={onCancel}>
              <Text style={[styles.buttonText, {color: GREEN}]}>
                {t('common.cancel')}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              style={[styles.button, {backgroundColor: color}]}
              onPress={onConfirm}>
              <Text style={[styles.buttonText, styles.confirmText]}>
                {confirmText}
              </Text>
            </Pressable>
          </View>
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
    backgroundColor: 'rgba(18, 19, 32, 0.6)',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 24,
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: {width: 0, height: 4},
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#212121',
  },
  message: {
    marginTop: 12,
    fontSize: 16,
    lineHeight: 24,
    color: '#424242',
  },
  actions: {
    flexDirection: 'row',
    marginTop: 24,
    gap: 12,
  },
  button: {
    flex: 1,
    minHeight: 48,
    borderRadius: 56,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  cancel: {
    borderWidth: 2,
    borderColor: GREEN,
    backgroundColor: '#ffffff',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  confirmText: {
    color: '#ffffff',
  },
});
