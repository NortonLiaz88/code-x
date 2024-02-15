import styled from 'styled-components/native';

interface ErrorProps {
  isError?: boolean;
}

export const LabelWrapper = styled.Text<ErrorProps>`
  font-family: 'Nunito-Regular';
  font-size: 14px;
  color: ${({isError}) => (isError ? '#E71E42' : '#9ca2ac')};
  margin-left: -40px;
`;

export const MessageHelper = styled.Text<ErrorProps>`
  font-family: 'Nunito-Regular';
  font-size: 12px;
  padding-left: 20px;
  color: ${({isError}) => (isError ? '#E71E42' : '#9ca2ac')};
`;
