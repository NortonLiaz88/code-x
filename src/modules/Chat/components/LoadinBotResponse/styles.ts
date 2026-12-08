import styled from 'styled-components/native';
import theme from '../../../../styles/theme';

export const LoadingWrapper = styled.View`
  flex-direction: row;
  align-items: center;
  column-gap: 8px;
  padding: 4px 16px 12px;
`;

export const LoadingText = styled.Text`
  font-family: ${theme.fonts.regular};
  font-size: 14px;
  color: ${theme.colors.muted};
`;
