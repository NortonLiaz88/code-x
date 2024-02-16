import React from 'react';
import {Pressable} from 'react-native';
import {Send, Add} from 'iconsax-react-native';

import {
  CloseButtonWrapper,
  InputMessageWrapper,
  InputTextMessage,
  SendButtonWrapper,
} from './styles';

interface Props {
  handleCancel: () => void;
  handleAddNewMessage: () => void;
  handleMessageChange: (value: string) => void;
  handleFocus: () => void;
  currentMessage: string;
}

export const InputMessage: React.FC<Props> = ({
  handleCancel,
  handleFocus,
  handleAddNewMessage,
  handleMessageChange,
  currentMessage,
}: Props) => {
  return (
    <InputMessageWrapper>
      <Pressable onPress={handleCancel}>
        <CloseButtonWrapper>
          <Add color={'#60B761'} />
        </CloseButtonWrapper>
      </Pressable>

      <InputTextMessage
        value={currentMessage}
        onFocus={handleFocus}
        onChangeText={value => handleMessageChange(value)}
        placeholder="Adicione uma mensagem"
        placeholderTextColor={'#BDBDBD'}
      />

      <Pressable
        onPress={handleAddNewMessage}
        disabled={currentMessage?.trim().length === 0}>
        <Send color={'#60B761'} width={32} height={32} />
      </Pressable>
    </InputMessageWrapper>
  );
};
