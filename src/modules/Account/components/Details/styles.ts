import styled from 'styled-components/native';
import theme from '../../../../styles/theme';

export const Card = styled.View`
  flex-direction: row;
  align-items: center;
  gap: 14px;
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

export const UsernameWrapper = styled.View`
  flex: 1;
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

export const EditButton = styled.TouchableOpacity.attrs({activeOpacity: 0.7})`
  min-height: 44px;
  justify-content: center;
  padding: 0 16px;
  border-radius: 22px;
  background-color: ${theme.colors.tint};
`;

export const EditText = styled.Text`
  font-family: ${theme.fonts.extraBold};
  font-size: 15px;
  color: ${theme.colors.primary};
`;
