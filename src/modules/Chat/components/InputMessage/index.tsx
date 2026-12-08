import React from 'react';
import {ArrowRight} from 'iconsax-react-native';

import {InputMessageWrapper, InputTextMessage, SendButton} from './styles';
import {t} from '../../../../i18n';
import theme from '../../../../styles/theme';

interface Props {
  handleAddNewMessage: () => void;
  handleMessageChange: (value: string) => void;
  handleFocus: () => void;
  currentMessage: string;
  disabled?: boolean;
}

export const InputMessage: React.FC<Props> = ({
  handleFocus,
  handleAddNewMessage,
  handleMessageChange,
  currentMessage,
  disabled = false,
}: Props) => {
  const canSend = !disabled && currentMessage?.trim().length > 0;

  return (
    <InputMessageWrapper>
      <InputTextMessage
        value={currentMessage}
        onFocus={handleFocus}
        onChangeText={value => handleMessageChange(value)}
        onSubmitEditing={() => canSend && handleAddNewMessage()}
        placeholder={t('chat.placeholder')}
        placeholderTextColor={theme.colors.muted}
        accessibilityLabel={t('chat.placeholder')}
        cursorColor={theme.colors.primary}
        selectionColor={theme.colors.primary}
        multiline={false}
      />

      {/* Filled green when there is something to send, grey before. */}
      <SendButton
        accessibilityRole="button"
        accessibilityLabel={t('chat.send')}
        accessibilityState={{disabled: !canSend}}
        onPress={handleAddNewMessage}
        disabled={!canSend}
        style={{
          backgroundColor: canSend
            ? theme.colors.primary
            : theme.colors.disabled,
        }}>
        {/* Without `size` the icon has no dimensions and fills its parent. */}
        <ArrowRight
          color={canSend ? theme.colors.onPrimary : theme.colors.muted}
          size={22}
        />
      </SendButton>
    </InputMessageWrapper>
  );
};
