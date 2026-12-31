import * as React from 'react';
import {ArrowRotateRight, Flag} from 'iconsax-react-native';

import {
  MessageWrapper,
  MessageBubbleWrapper,
  MessageText,
  ReportButton,
  ResendButton,
  StatusText,
} from './styles';
import {Message, MessageStatus} from '../../../../models/message';
import {STUDENT_ID} from '../../hooks/useMessage';
import {RichText} from '../RichText';
import theme from '../../../../styles/theme';
import {t} from '../../../../i18n';
import Logi from '../../../../components/Logi';

// With the button's 36 x 32, a 48 x 48 target.
const REPORT_HIT_SLOP = {top: 10, bottom: 6, left: 6, right: 6};

export interface TextMessageProps {
  item: Message;
  // A prop, not read from the chat context: reading it would render every
  // message on any change to the chat, a keystroke included.
  onResend: (message: Message) => void;
  // Same: stable, or every message renders again.
  onReport: (message: Message) => void;
}

// Text appears whole, never typed out letter by letter: the testers asked
// for no typing animation. The tutor writes Markdown; the student's own
// text stays plain.
export const TextMessageComponent: React.FC<TextMessageProps> = ({
  item,
  onResend,
  onReport,
}: TextMessageProps) => {
  const isStudent = item.author.id === STUDENT_ID;
  // Code samples need room: a tutor message with code uses more of the width.
  const hasCode = !isStudent && item.text.includes('```');

  return (
    <MessageWrapper isAuthor={isStudent}>
      {/* Decoration: Logi marks the tutor's side, screen readers skip it. */}
      {!isStudent && <Logi size={28} />}
      {item?.status === MessageStatus.Failed && (
        <ResendButton
          accessibilityRole="button"
          accessibilityLabel={t('chat.resend')}
          // Which one: the button comes before the message.
          accessibilityHint={item.text}
          onPress={() => onResend(item)}>
          <ArrowRotateRight size="18" color={theme.colors.onPrimary} />
        </ResendButton>
      )}

      <MessageBubbleWrapper isAuthor={isStudent} wide={hasCode}>
        {isStudent ? (
          // On screen the side and the colour say who wrote it.
          <MessageText
            accessibilityLabel={t('chat.yourMessage', {text: item.text})}>
            {item.text}
          </MessageText>
        ) : (
          <RichText text={item.text} />
        )}
        {item?.status === MessageStatus.Waiting && (
          <StatusText>{t('chat.waiting')}</StatusText>
        )}
        {item?.status === MessageStatus.Failed && (
          <StatusText>{item.failure ?? t('chat.notSent')}</StatusText>
        )}
        {/* Google Play asks that AI answers can be reported in the app.
            Inside the bubble, so code answers keep their whole width. */}
        {item.generated && (
          <ReportButton
            accessibilityRole="button"
            accessibilityLabel={t('chat.report.button')}
            hitSlop={REPORT_HIT_SLOP}
            onPress={() => onReport(item)}>
            <Flag size="18" color={theme.colors.muted} />
          </ReportButton>
        )}
      </MessageBubbleWrapper>
    </MessageWrapper>
  );
};
