import styled from 'styled-components/native';
import theme from '../../../../styles/theme';
import {Touchable} from '../../../../components/Touchable';

export const Card = styled.View<{$tall?: boolean}>`
  flex-direction: row;
  flex-wrap: wrap;
  align-items: center;
  gap: ${({$tall}) => ($tall ? 12 : 14)}px;
  padding: 14px 16px;
  margin-bottom: 16px;
  border-radius: ${theme.radii.card}px;
  border: 1px solid ${theme.colors.line};
  background-color: ${theme.colors.surface};
`;

export const ProfileImageWrapper = styled.View`
  width: 56px;
  height: 56px;
  border-radius: 28px;
  justify-content: center;
  align-items: center;
  background-color: ${theme.colors.tint};
`;

export const Initial = styled.Text`
  font-family: ${theme.fonts.extraBold};
  font-size: 24px;
  color: ${theme.colors.primary};
`;

// The name's room at the normal font size. With a larger one it asks for
// more, and the button goes under it instead of leaving it four letters.
const NAME_WIDTH = 80;

export const UsernameWrapper = styled.View<{$fontScale: number}>`
  flex: 1 1 ${({$fontScale}) => NAME_WIDTH * $fontScale}px;
  min-width: 0;
`;

export const Username = styled.Text`
  font-family: ${theme.fonts.extraBold};
  font-size: 18px;
  line-height: 24px;
  color: ${theme.colors.ink};
`;

export const Since = styled.Text`
  font-family: ${theme.fonts.regular};
  font-size: 14px;
  line-height: 20px;
  color: ${theme.colors.muted};
`;

// With the course and the progress under it (MVP 2) the button is a
// little narrower, so the date stays on one line.
export const EditButton = styled(Touchable).attrs({activeOpacity: 0.7})<{
  $tall?: boolean;
}>`
  min-height: 48px;
  justify-content: center;
  padding: 0 ${({$tall}) => ($tall ? 14 : 16)}px;
  border-radius: 24px;
  background-color: ${theme.colors.tint};
`;

export const EditText = styled.Text`
  font-family: ${theme.fonts.extraBold};
  font-size: 15px;
  color: ${theme.colors.primary};
`;
