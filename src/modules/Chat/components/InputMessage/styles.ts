import styled from 'styled-components/native';
import theme from '../../../../styles/theme';

// A white bar under the chat: the field and a round send button.
export const InputMessageWrapper = styled.View`
  width: 100%;
  flex-direction: row;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  background-color: ${theme.colors.surface};
  border-top-width: 1px;
  border-top-color: ${theme.colors.line};
`;

export const InputTextMessage = styled.TextInput`
  flex: 1;
  min-height: 48px;
  padding: 0 18px;
  border-radius: 24px;
  border: 1px solid ${theme.colors.lineStrong};
  background-color: ${theme.colors.ground};
  color: ${theme.colors.ink};
  font-family: ${theme.fonts.regular};
  font-size: 16px;
`;

export const SendButton = styled.Pressable`
  width: 48px;
  height: 48px;
  border-radius: 24px;
  align-items: center;
  justify-content: center;
`;
