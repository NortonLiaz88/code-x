import styled from 'styled-components/native';
import theme from '../../styles/theme';

export const InterviewWrapper = styled.View`
  flex-direction: row;
  align-items: center;
  gap: 12px;
  padding: 12px 20px 20px;
`;

export const InterviewQuestion = styled.Text`
  flex: 1;
  font-family: ${theme.fonts.extraBold};
  font-size: 22px;
  line-height: 28px;
  color: ${theme.colors.ink};
`;
