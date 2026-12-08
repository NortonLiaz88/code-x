import styled from 'styled-components/native';
import theme from '../../styles/theme';

// Shared by sign-in and the two password reset screens.
export const Container = styled.View`
  flex: 1;
  background-color: ${theme.colors.surface};
  padding-bottom: 28px;
`;

export const Intro = styled.View`
  gap: 12px;
  padding: 16px 20px 0;
`;

export const Title = styled.Text`
  font-family: ${theme.fonts.extraBold};
  font-size: 28px;
  line-height: 34px;
  color: ${theme.colors.ink};
  padding: 8px 20px 0;
`;

export const Subtitle = styled.Text`
  font-family: ${theme.fonts.regular};
  font-size: 16px;
  line-height: 24px;
  color: ${theme.colors.text};
`;

export const Form = styled.View`
  width: 100%;
  margin-top: 28px;
  padding: 0 20px;
`;

export const ForgotLink = styled.TouchableOpacity`
  align-self: flex-end;
  min-height: 44px;
  justify-content: center;
  margin-top: -8px;
`;

export const LinkText = styled.Text`
  font-family: ${theme.fonts.bold};
  font-size: 15px;
  color: ${theme.colors.primary};
`;

export const Footer = styled.View`
  flex: 1;
  justify-content: flex-end;
  gap: 8px;
  padding: 16px 20px 0;
`;

export const SignUpRow = styled.View`
  min-height: 44px;
  flex-direction: row;
  align-items: center;
  justify-content: center;
  gap: 6px;
`;

export const SignUpText = styled.Text`
  font-family: ${theme.fonts.regular};
  font-size: 15px;
  color: ${theme.colors.text};
`;
