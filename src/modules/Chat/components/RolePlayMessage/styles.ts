import {css} from 'styled-components';
import styled from 'styled-components/native';

export interface TextMessageProps {
  isAuthor: boolean;
  background: string;
  borderColor?: string;
  textColor?: string;
}

export interface TextProps {
  textColor: string;
  isAuthor?: boolean;
}

export const MessageWrapper = styled.View<TextMessageProps>`
  flex-direction: row;
  margin-top: 16px;
  margin-bottom: 16px;

  align-items: center;

  ${({isAuthor}) =>
    isAuthor
      ? css`
          justify-content: flex-end;
          margin-right: 16px;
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
  max-width: 70%;
  padding: 20px;
  border-radius: 40px;
  flex-direction: row;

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

  ${({background}) =>
    background &&
    css`
      background-color: ${background};
    `}

  ${({borderColor}) =>
    borderColor &&
    css`
      border: 2px solid ${borderColor};
    `}
`;

export const MessageText = styled.Text<TextProps>`
  color: #fff;
  font-size: 16px;
  font-style: normal;
  font-weight: 500;
  line-height: 24px; /* 150% */

  ${({textColor}) =>
    textColor &&
    css`
      color: ${textColor};
    `}

  ${({isAuthor}) =>
    isAuthor &&
    css`
      color: #10111e;
    `}
`;
