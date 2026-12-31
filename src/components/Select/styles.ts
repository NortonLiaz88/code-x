import styled, {css} from 'styled-components/native';
import theme from '../../styles/theme';
import {Touchable} from '../Touchable';

interface Props {
  active: boolean;
}

export const SelectWrapper = styled.ScrollView`
  padding: 0 24px;
`;

// A choice card: thin grey line when free, a thicker green line on soft
// green when chosen, so the choice shows by more than colour.
export const SelectButton = styled(Touchable).attrs({
  activeOpacity: 0.7,
})<Props>`
  flex-direction: row;
  align-items: center;
  gap: 14px;
  min-height: 60px;
  padding: 12px 16px;
  border-radius: ${theme.radii.card}px;

  ${({active}) =>
    active
      ? css`
          border: 2px solid ${theme.colors.primary};
          background-color: ${theme.colors.tint};
        `
      : css`
          border: 1px solid ${theme.colors.lineStrong};
          background-color: ${theme.colors.surface};
        `}
`;

export const SelectText = styled.Text`
  flex: 1;
  font-family: ${theme.fonts.bold};
  font-size: 16px;
  line-height: 22px;
  color: ${theme.colors.ink};
`;

// The radio circle (one answer) or the checkbox square (several).
export const SelectMark = styled.View<Props & {square?: boolean}>`
  width: 22px;
  height: 22px;
  border-radius: ${({square}) => (square ? 6 : 11)}px;
  border: 2px solid
    ${({active}) => (active ? theme.colors.primary : theme.colors.muted)};
  align-items: center;
  justify-content: center;
`;

export const SelectMarkFill = styled.View<{square?: boolean}>`
  width: 10px;
  height: 10px;
  border-radius: ${({square}) => (square ? 2 : 5)}px;
  background-color: ${theme.colors.primary};
`;
