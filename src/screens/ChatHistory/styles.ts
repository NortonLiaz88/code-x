import styled from 'styled-components/native';

export const ScreenWrapper = styled.View`
  flex: 1;
  background-color: #ffffff;
`;

export const HeaderWrapper = styled.View`
  flex-direction: row;
  align-items: center;
  gap: 12px;
  padding: 16px 8px;
  background-color: #60b761;
`;

export const HeaderTitle = styled.Text`
  color: #fff;
  font-family: 'Nunito-Bold';
  font-size: 20px;
  line-height: 22px;
`;

export const SectionTitle = styled.Text`
  font-family: 'Nunito-Bold';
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
  font-family: 'Nunito-Regular';
  font-size: 16px;
  color: #212121;
`;

export const EmptyText = styled.Text`
  font-family: 'Nunito-Regular';
  font-size: 16px;
  color: #616161;
  text-align: center;
  padding: 24px 16px;
`;

export const RetryButton = styled.TouchableOpacity`
  align-self: center;
  padding: 12px 24px;
  border-radius: 100px;
  border: 1px solid #60b761;
`;

export const RetryText = styled.Text`
  font-family: 'Nunito-Bold';
  color: #2e7d32;
`;
