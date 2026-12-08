import styled from 'styled-components/native';
import theme from '../../styles/theme';

export const ScreenWrapper = styled.View`
  flex: 1;
  background-color: #ffffff;
`;

export const SectionTitle = styled.Text`
  font-family: ${theme.fonts.bold};
  font-size: 18px;
  color: #212121;
  padding: 16px 16px 8px;
  background-color: #ffffff;
`;

export const ConversationItem = styled.TouchableOpacity`
  padding: 16px;
  margin: 0 16px 8px;
  border-radius: 16px;
  background-color: #f2f2f7;
`;

export const ConversationDate = styled.Text`
  font-family: ${theme.fonts.regular};
  font-size: 16px;
  color: #212121;
`;

export const EmptyText = styled.Text`
  font-family: ${theme.fonts.regular};
  font-size: 16px;
  color: #616161;
  text-align: center;
  padding: 24px 16px;
`;

export const RetryButton = styled.TouchableOpacity`
  align-self: center;
  padding: 12px 24px;
  border-radius: 100px;
  border: 1px solid ${theme.colors.brand};
`;

export const RetryText = styled.Text`
  font-family: ${theme.fonts.bold};
  color: #2e7d32;
`;
