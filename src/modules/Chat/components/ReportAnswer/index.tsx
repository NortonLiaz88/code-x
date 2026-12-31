import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {useMotion} from '../../../../hooks/useMotion';
import {t} from '../../../../i18n';
import theme from '../../../../styles/theme';
import {ReportReason} from '../../service/chat-service';

const REASONS: ReportReason[] = ['offensive', 'wrong', 'other'];

interface Props {
  visible: boolean;
  onChoose: (reason: ReportReason) => void;
  onCancel: () => void;
}

/**
 * Asks why a tutor answer is being reported: one button per reason, so a
 * single tap sends it. The same card as ConfirmDialog: it fades in and
 * closes on Cancel, a tap outside or the back button, and scrolls with a
 * large font.
 */
export const ReportAnswerDialog: React.FC<Props> = ({
  visible,
  onChoose,
  onCancel,
}) => {
  const {reduced} = useMotion();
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
              {t('chat.report.title')}
            </Text>
            <Text style={styles.message}>{t('chat.report.message')}</Text>
            <View style={styles.reasons}>
              {REASONS.map(reason => (
                <Pressable
                  key={reason}
                  accessibilityRole="button"
                  style={[styles.button, styles.reason]}
                  onPress={() => onChoose(reason)}>
                  <Text style={[styles.buttonText, styles.reasonText]}>
                    {t(`chat.report.${reason}`)}
                  </Text>
                </Pressable>
              ))}
              <Pressable
                accessibilityRole="button"
                style={styles.button}
                onPress={onCancel}>
                <Text style={[styles.buttonText, styles.cancelText]}>
                  {t('common.cancel')}
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    backgroundColor: theme.colors.backdrop,
  },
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
  reasons: {
    marginTop: 20,
    gap: 10,
  },
  button: {
    minHeight: 52,
    borderRadius: theme.radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  reason: {
    backgroundColor: theme.colors.tint,
  },
  buttonText: {
    fontFamily: theme.fonts.extraBold,
    fontSize: 16,
    textAlign: 'center',
  },
  reasonText: {
    color: theme.colors.primary,
  },
  cancelText: {
    color: theme.colors.muted,
  },
});
