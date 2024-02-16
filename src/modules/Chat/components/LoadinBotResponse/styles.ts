import {css} from 'styled-components';
import styled from 'styled-components/native';

export interface TextMessageProps {
  isAuthor: boolean;
}

export const MessageWrapper = styled.View<TextMessageProps>`
  flex-direction: row;
  margin-top: 16px;
  margin-bottom: 16px;

  align-items: center;

  padding-left: 16px;
  ${({isAuthor}) =>
    isAuthor
      ? css`
          justify-content: flex-end;
          margin-right: 8px;
        `
      : css`
          padding-left: 16px;
          justify-content: flex-start;
        `}
`;

export const MessageLogoWrapper = styled.View`
  justify-content: center;
  align-items: center;

  height: 60px;
  width: 60px;
  border-radius: 60px;
  border: 1px solid #1ea0e7;

  background: rgba(30, 160, 231, 0.27);
`;

export const MessageBubbleWrapper = styled.View<TextMessageProps>`
  flex-direction: row;
  align-items: center;
  justify-content: center;
  padding: 0 20px 0px 20px;
  border-radius: 40px;

  margin-left: 14px;
  ${({isAuthor}) =>
    isAuthor
      ? css`
          border-bottom-right-radius: 0px;
          background-color: #1ea0e7;
        `
      : css`
          border-bottom-left-radius: 0px;
          background-color: #1e2137;
        `}
`;

export const MessageText = styled.Text`
  color: #fff;
  font-size: 16px;
  font-style: normal;
  font-weight: 500;
  line-height: 24px; /* 150% */
`;
