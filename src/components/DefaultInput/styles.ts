import styled from 'styled-components/native';
import theme from '../../styles/theme';

interface ErrorProps {
  isError?: boolean;
}

export const MessageHelper = styled.Text<ErrorProps>`
  font-family: ${theme.fonts.regular};
  font-size: 12px;
  padding-left: 20px;
  margin-top: 4px;
  color: ${({isError}) => (isError ? theme.colors.danger : theme.colors.muted)};
`;
