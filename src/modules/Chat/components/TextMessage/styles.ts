import {css} from 'styled-components';
import styled from 'styled-components/native';
import theme from '../../../../styles/theme';

export interface TextMessageProps {
  isAuthor: boolean;
}

export const MessageWrapper = styled.View<TextMessageProps>`
  flex-direction: row;
  margin-bottom: 16px;

  align-items: center;
  justify-content: center;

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

export const ResendButton = styled.TouchableOpacity`
  padding: 8px;
  background-color: #d7265b;
  border-radius: 32px;
  height: 32px;
`;

export const MessageBubbleWrapper = styled.View<
  TextMessageProps & {wide?: boolean}
>`
  max-width: ${({wide}) => (wide ? '88%' : '70%')};
  ${({wide}) => (wide ? 'flex-shrink: 1;' : '')}
  padding: 20px;
  border-radius: 24px;

  margin-left: 14px;
  ${({isAuthor}) =>
    isAuthor
      ? css`
          border-top-right-radius: 0px;
          background-color: #81e299;
        `
      : css`
          border-top-left-radius: 0px;
          background-color: #f2f2f7;
        `}
`;

export const MessageText = styled.Text`
  color: #2c2c2e;
  font-size: 16px;
  font-style: normal;
  font-family: ${theme.fonts.regular};
  line-height: 24px; /* 150% */
`;

export const StatusText = styled.Text`
  margin-top: 4px;
  color: #48484a;
  font-size: 13px;
  font-family: ${theme.fonts.regular};
`;
