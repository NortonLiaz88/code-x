import styled from 'styled-components/native';
import theme from '../../../../styles/theme';
import {Touchable} from '../../../../components/Touchable';

export const PickerWrapper = styled.View`
  gap: 10px;
  padding: 8px 16px;
`;

export const PickerTitle = styled.Text`
  font-family: ${theme.fonts.extraBold};
  font-size: 17px;
  line-height: 24px;
  color: ${theme.colors.ink};
  margin-bottom: 2px;
`;

// White cards on the soft grey chat, one choice per row; green is kept
// for the icons, so the list does not turn into a wall of outlines.
export const Choice = styled(Touchable).attrs({activeOpacity: 0.7})`
  flex-direction: row;
  align-items: center;
  gap: 14px;
  min-height: 64px;
  padding: 10px 14px;
  border: 1px solid ${theme.colors.line};
  border-radius: ${theme.radii.card}px;
  background-color: ${theme.colors.surface};
`;

// The soft square behind a scenario's icon.
export const ChoiceIcon = styled.View`
  width: 40px;
  height: 40px;
  border-radius: 12px;
  align-items: center;
  justify-content: center;
  background-color: ${theme.colors.tint};
`;

export const ChoiceText = styled.Text`
  flex-shrink: 1;
  font-family: ${theme.fonts.extraBold};
  font-size: 16px;
  line-height: 22px;
  color: ${theme.colors.ink};
`;
