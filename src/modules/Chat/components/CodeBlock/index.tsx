import React, {useContext, useEffect, useRef, useState} from 'react';
import {
  AccessibilityInfo,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {Code1, Copy, CopySuccess, Maximize4} from 'iconsax-react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {t} from '../../../../i18n';
import {Fade} from '../../../../components/Fade';
import {LiveMessage} from '../MessageRow/live';
import {codeLanguage} from './languages';

const COPIED_MS = 2000;
const CARD_ICON = '#B0BEC5';
const SHEET_ICON = '#424242';

/**
 * The clipboard module throws as soon as it is imported when the installed
 * app was built without it, which took the whole chat down. Loading it on
 * first use keeps the chat working; without it, Copy opens the share sheet.
 */
function copyToClipboard(text: string): boolean {
  try {
    const lib = require('@react-native-clipboard/clipboard');
    (lib.default ?? lib).setString(text);
    return true;
  } catch {
    Share.share({message: text});
    return false;
  }
}

/** Copies the code and says so for a moment, on screen and to TalkBack. */
function useCopy(code: string) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = () => {
    if (!copyToClipboard(code)) {
      return;
    }
    setCopied(true);
    AccessibilityInfo.announceForAccessibility(t('chat.code.copied'));
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), COPIED_MS);
  };
  return {copied, copy};
}

interface ActionProps {
  label: string;
  icon: React.ReactNode;
  onPress: () => void;
}

const Action: React.FC<ActionProps> = ({label, icon, onPress}) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={label}
    hitSlop={8}
    style={styles.action}
    onPress={onPress}>
    {icon}
    <Text style={styles.actionText}>{label}</Text>
  </Pressable>
);

interface Props {
  code: string;
  language?: string;
}

/**
 * A code sample in a tutor message: a preview with the language, Copy and
 * Open. Open slides up a sheet with the whole sample in a bigger font.
 * Arriving in a reply, it fades in on its own, quicker than the message.
 */
export const CodeBlock: React.FC<Props> = ({code, language}) => {
  const live = useContext(LiveMessage);
  const [open, setOpen] = useState(false);
  const {copied, copy} = useCopy(code);
  const insets = useSafeAreaInsets();
  const lang = codeLanguage(language);
  const name = lang?.name ?? t('chat.code.title');
  // The language's logo, or a plain code icon when there is none.
  const logo = (size: number, color: string) =>
    lang?.Icon ? (
      <lang.Icon width={size} height={size} />
    ) : (
      <Code1 size={size} color={color} />
    );

  const copyIcon = copied ? (
    <CopySuccess size={18} color="#A5D6A7" />
  ) : (
    <Copy size={18} color="#ECEFF1" />
  );
  const copyLabel = copied ? t('chat.code.copied') : t('chat.code.copy');

  return (
    <Fade appear={live}>
      <View style={styles.card} accessibilityLabel={t('chat.codeBlock')}>
        <View style={styles.header}>
          <View style={styles.title}>
            {logo(18, CARD_ICON)}
            <Text style={styles.language}>{name}</Text>
          </View>
          <View style={styles.actions}>
            <Action label={copyLabel} icon={copyIcon} onPress={copy} />
            <Action
              label={t('chat.code.open')}
              icon={<Maximize4 size={18} color="#ECEFF1" />}
              onPress={() => setOpen(true)}
            />
          </View>
        </View>
        {/* Code keeps its lines: it scrolls sideways instead of wrapping. */}
        <ScrollView horizontal contentContainerStyle={styles.preview}>
          <Text style={styles.code} numberOfLines={8}>
            {code}
          </Text>
        </ScrollView>

        <Modal
          transparent
          statusBarTranslucent
          animationType="slide"
          visible={open}
          onRequestClose={() => setOpen(false)}>
          <View style={styles.backdrop}>
            <Pressable
              style={StyleSheet.absoluteFill}
              accessible={false}
              onPress={() => setOpen(false)}
            />
            <View
              style={[styles.sheet, {paddingBottom: 16 + insets.bottom}]}
              accessibilityViewIsModal>
              <View style={styles.handle} />
              <View style={styles.sheetHeader}>
                {logo(28, SHEET_ICON)}
                <Text style={styles.sheetTitle} accessibilityRole="header">
                  {name}
                </Text>
              </View>
              <ScrollView style={styles.sheetCode}>
                <ScrollView horizontal contentContainerStyle={styles.preview}>
                  <Text style={[styles.code, styles.codeLarge]} selectable>
                    {code}
                  </Text>
                </ScrollView>
              </ScrollView>
              <View style={styles.sheetActions}>
                <Pressable
                  accessibilityRole="button"
                  style={[styles.sheetButton, styles.closeButton]}
                  onPress={() => setOpen(false)}>
                  <Text style={[styles.sheetButtonText, styles.closeText]}>
                    {t('chat.code.close')}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  style={[styles.sheetButton, styles.copyButton]}
                  onPress={copy}>
                  <Text style={[styles.sheetButtonText, styles.copyText]}>
                    {copied ? t('chat.code.copied') : t('chat.code.copyAll')}
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </Fade>
  );
};

const styles = StyleSheet.create({
  card: {
    marginVertical: 8,
    borderRadius: 12,
    backgroundColor: '#263238',
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#1C262B',
  },
  title: {flexDirection: 'row', alignItems: 'center', gap: 8},
  language: {
    fontSize: 13,
    fontWeight: '600',
    color: '#CFD8DC',
  },
  actions: {flexDirection: 'row', gap: 16},
  action: {flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 32},
  actionText: {fontSize: 13, color: '#ECEFF1', fontWeight: '600'},
  preview: {padding: 12},
  code: {
    fontFamily: 'monospace',
    fontSize: 15,
    lineHeight: 22,
    color: '#ECEFF1',
  },
  codeLarge: {fontSize: 16, lineHeight: 24},
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(18, 19, 32, 0.6)',
  },
  // Tall enough to read a whole sample without scrolling.
  sheet: {
    height: '60%',
    paddingTop: 8,
    paddingHorizontal: 16,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    backgroundColor: '#ffffff',
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#BDBDBD',
    marginBottom: 12,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#212121',
  },
  sheetCode: {
    flex: 1,
    borderRadius: 12,
    backgroundColor: '#263238',
  },
  sheetActions: {flexDirection: 'row', gap: 12, marginTop: 16},
  sheetButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButton: {borderWidth: 2, borderColor: '#2E7D32'},
  copyButton: {backgroundColor: '#2E7D32'},
  sheetButtonText: {fontSize: 16, fontWeight: '600'},
  closeText: {color: '#2E7D32'},
  copyText: {color: '#ffffff'},
});
