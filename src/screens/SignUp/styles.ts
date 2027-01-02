import {RFValue} from 'react-native-responsive-fontsize';
import styled from 'styled-components/native';
import theme from '../../styles/theme';
import {Touchable} from '../../components/Touchable';

export const Wrapper = styled.View`
  flex: 1;
  background-color: ${theme.colors.surface};
  padding-bottom: 28px;
`;

// Each field keeps its own bottom margin, so no extra gap here.
export const Fields = styled.View`
  padding: 0 20px;
`;

export const AccountNote = styled.Text`
  font-family: ${theme.fonts.regular};
  font-size: 16px;
  line-height: 24px;
  color: ${theme.colors.text};
  margin: 16px 0;
`;

export const Options = styled.View`
  padding: 0 20px;
  row-gap: 10px;
`;

export const Hint = styled.Text`
  font-family: ${theme.fonts.regular};
  font-size: ${RFValue(14)}px;
  color: ${theme.colors.muted};
  padding: 0 20px;
  margin-top: 8px;
`;

export const ErrorText = styled.Text`
  font-family: ${theme.fonts.regular};
  font-size: 13px;
  color: ${theme.colors.danger};
  padding: 8px 20px 0;
`;

export const ButtonWrapper = styled.View`
  padding: 16px 20px 0;
  align-items: center;
`;

export const Consent = styled.View`
  margin-left: -16px;
`;

// 48 dp to touch. The words stay under the checkbox's; the rest of the
// target is below them, clear of the checkbox.
export const ConsentLink = styled(Touchable)`
  min-height: 48px;
  padding: 0 16px 0 72px;
`;

export const ConsentLinkText = styled.Text`
  font-family: ${theme.fonts.bold};
  font-size: ${RFValue(14)}px;
  color: ${theme.colors.primary};
  text-decoration-line: underline;
`;
