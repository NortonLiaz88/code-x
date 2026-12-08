import styled from 'styled-components/native';
import theme from '../../../../styles/theme';

export const LoadingWrapper = styled.View`
  flex-direction: row;
  align-items: center;
  column-gap: 8px;
  padding: 8px 16px;
`;

export const LoadingText = styled.Text`
  font-family: ${theme.fonts.regular};
  font-size: 14px;
  color: #616161;
`;
