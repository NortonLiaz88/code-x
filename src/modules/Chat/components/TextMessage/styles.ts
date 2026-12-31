import {css} from 'styled-components';
import styled from 'styled-components/native';
import theme from '../../../../styles/theme';
import {Touchable} from '../../../../components/Touchable';

export interface TextMessageProps {
  isAuthor: boolean;
}

// The student's messages sit on the right, the tutor's on the left with
// Logi beside them; both end at the bottom so Logi lines up with the end
// of the answer.
export const MessageWrapper = styled.View<TextMessageProps>`
  flex-direction: row;
  align-items: flex-end;
  gap: 8px;
  margin-bottom: 12px;
  padding: 0 16px;
  justify-content: ${({isAuthor}) => (isAuthor ? 'flex-end' : 'flex-start')};
`;

export const ResendButton = styled(Touchable)`
  width: 48px;
  height: 48px;
  border-radius: 24px;
  align-items: center;
  justify-content: center;
  background-color: ${theme.colors.danger};
  align-self: center;
`;

// Quiet, in the answer's bottom corner: an outline icon in the muted colour.
// The negative margins tuck it into the bubble's padding.
export const ReportButton = styled(Touchable)`
  align-self: flex-end;
  width: 36px;
  height: 32px;
  margin: 2px -10px -8px 0;
  align-items: center;
  justify-content: center;
`;

// Student: soft green with a small corner at the bottom right. Tutor:
// white with a thin line and the small corner at the bottom left, by Logi.
export const MessageBubbleWrapper = styled.View<
  TextMessageProps & {wide?: boolean}
>`
  max-width: ${({wide}) => (wide ? '88%' : '75%')};
  flex-shrink: 1;
  padding: 12px 16px;
  border-radius: ${theme.radii.bubble}px;
  border-width: 1px;
  ${({isAuthor}) =>
    isAuthor
      ? css`
          border-bottom-right-radius: 6px;
          background-color: ${theme.colors.tint};
          border-color: ${theme.colors.tintBorder};
        `
      : css`
          border-bottom-left-radius: 6px;
          background-color: ${theme.colors.surface};
          border-color: ${theme.colors.line};
        `}
`;

export const MessageText = styled.Text`
  color: ${theme.colors.ink};
  font-size: 16px;
  font-family: ${theme.fonts.regular};
  line-height: 24px;
`;

export const StatusText = styled.Text`
  margin-top: 4px;
  color: ${theme.colors.muted};
  font-size: 13px;
  font-family: ${theme.fonts.regular};
`;
