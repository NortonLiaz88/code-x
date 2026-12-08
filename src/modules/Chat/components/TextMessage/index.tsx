import * as React from 'react';
import {ArrowRotateRight} from 'iconsax-react-native';

import {
  MessageWrapper,
  MessageBubbleWrapper,
  MessageText,
  ResendButton,
  StatusText,
} from './styles';
import {Message, MessageStatus} from '../../../../models/message';
import {STUDENT_ID} from '../../hooks/useMessage';
import {RichText} from '../RichText';
import theme from '../../../../styles/theme';
import {t} from '../../../../i18n';
import Logi from '../../../../components/Logi';

export interface TextMessageProps {
  item: Message;
  // A prop, not read from the chat context: reading it would render every
  // message on any change to the chat, a keystroke included.
  onResend: (message: Message) => void;
}

// Text appears whole, never typed out letter by letter: the testers asked
// for no typing animation. The tutor writes Markdown; the student's own
// text stays plain.
export const TextMessageComponent: React.FC<TextMessageProps> = ({
  item,
  onResend,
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
          onPress={() => onResend(item)}>
          <ArrowRotateRight size="18" color={theme.colors.onPrimary} />
        </ResendButton>
      )}

      <MessageBubbleWrapper isAuthor={isStudent} wide={hasCode}>
        {isStudent ? (
          <MessageText>{item.text}</MessageText>
        ) : (
          <RichText text={item.text} />
        )}
        {item?.status === MessageStatus.Waiting && (
          <StatusText>{t('chat.waiting')}</StatusText>
        )}
      </MessageBubbleWrapper>
    </MessageWrapper>
  );
};
