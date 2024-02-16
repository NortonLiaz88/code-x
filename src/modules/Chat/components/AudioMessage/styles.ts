import styled, {css} from 'styled-components/native';

export interface AudioMessageProps {
  isAuthor: boolean;
}

export const MessageWrapper = styled.View<AudioMessageProps>`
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

export const MessageBubbleWrapper = styled.View<AudioMessageProps>`
  /* max-width: 85%; */
  padding: 20px;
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

export const TextMessage = styled.View`
  padding: 8px;
`;
