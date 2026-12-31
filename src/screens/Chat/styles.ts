import styled from 'styled-components/native';
import theme from '../../styles/theme';

// Soft grey, so the tutor's white bubbles stand out.
export const ChatWrapper = styled.View`
  flex: 1;
  background-color: ${theme.colors.ground};
`;

export const MessageList = styled.FlatList`
  padding-top: 16px;
  padding-bottom: 16px;
`;

export const KeyboardAvoidingViewContainer = styled.KeyboardAvoidingView`
  flex: 1;
`;

// A calm, steady notice: no colour alarm, no animation.
export const OfflineNotice = styled.Text`
  margin: 8px 16px 0;
  padding: 8px 12px;
  border-radius: 12px;
  background-color: #f2f2f7;
  color: #2c2c2e;
  font-size: 14px;
  font-family: ${theme.fonts.regular};
`;

// Calm, like a caption: it informs, and nothing is wrong.
export const QuestionsLeft = styled.Text`
  margin: 8px 16px 0;
  color: ${theme.colors.muted};
  font-size: 14px;
  font-family: ${theme.fonts.regular};
`;
