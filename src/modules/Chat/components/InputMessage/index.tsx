import React from 'react';
import {Pressable} from 'react-native';
import {Send} from 'iconsax-react-native';

import {InputMessageWrapper, InputTextMessage} from './styles';
import {t} from '../../../../i18n';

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
        placeholderTextColor={'#757575'}
      />

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('chat.send')}
        onPress={handleAddNewMessage}
        disabled={!canSend}>
        <Send color={canSend ? '#60B761' : '#BDBDBD'} width={32} height={32} />
      </Pressable>
    </InputMessageWrapper>
  );
};
