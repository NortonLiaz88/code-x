import styled from 'styled-components/native';
import theme from '../../styles/theme';

interface ErrorProps {
  isError?: boolean;
}

// The line under a field: the hint in grey, or the error in red.
export const MessageHelper = styled.Text<ErrorProps>`
  font-family: ${({isError}) =>
    isError ? theme.fonts.semiBold : theme.fonts.regular};
  font-size: 13px;
  line-height: 18px;
  margin-top: 6px;
  color: ${({isError}) => (isError ? theme.colors.danger : theme.colors.muted)};
`;
