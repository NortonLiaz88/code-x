import styled from 'styled-components/native';
import theme from '../../styles/theme';
import {Touchable} from '../../components/Touchable';

// Scrolls when the font is large; otherwise it fills the screen.
export const Wrapper = styled.ScrollView.attrs({
  contentContainerStyle: {
    flexGrow: 1,
    paddingTop: 56,
    paddingHorizontal: 24,
    paddingBottom: 28,
  },
})`
  flex: 1;
  background-color: ${theme.colors.surface};
`;

export const Middle = styled.View`
  flex-grow: 1;
  padding: 16px 0;
  align-items: center;
  justify-content: center;
  gap: 16px;
`;

export const Greeting = styled.View`
  padding: 10px 16px;
  border-radius: 20px;
  border-bottom-left-radius: 6px;
  border: 1px solid ${theme.colors.line};
  background-color: ${theme.colors.ground};
`;

export const GreetingText = styled.Text`
  font-family: ${theme.fonts.bold};
  font-size: 16px;
  color: ${theme.colors.ink};
`;

export const LogoImageWrapper = styled.View`
  width: 220px;
  height: 220px;
  border-radius: 110px;
  justify-content: center;
  align-items: center;
  background-color: #f1f8f2;
`;

export const SubTitle = styled.Text`
  max-width: 300px;
  font-family: ${theme.fonts.regular};
  font-size: 18px;
  line-height: 26px;
  color: ${theme.colors.text};
  text-align: center;
`;

export const ButtonWrapper = styled.View`
  gap: 12px;
`;

export const TestLogin = styled(Touchable).attrs({activeOpacity: 0.7})`
  min-height: 48px;
  flex-direction: row;
  align-items: center;
  justify-content: center;
  gap: 8px;
`;

export const BetaTag = styled.View`
  padding: 2px 6px;
  border-radius: 6px;
  background-color: #fff3d6;
`;

export const BetaText = styled.Text`
  font-family: ${theme.fonts.extraBold};
  font-size: 11px;
  letter-spacing: 0.6px;
  color: #7a4f00;
`;

export const TestLoginText = styled.Text`
  font-family: ${theme.fonts.bold};
  font-size: 14px;
  color: ${theme.colors.muted};
`;
