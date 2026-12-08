import {RFValue} from 'react-native-responsive-fontsize';
import styled from 'styled-components/native';
import theme from '../../styles/theme';

export const Wrapper = styled.KeyboardAvoidingView`
  flex: 1;
  background-color: ${theme.colors.surface};
  padding-bottom: 28px;
`;

export const Content = styled.ScrollView`
  flex: 1;
`;

// Each field keeps its own bottom margin, so no extra gap here.
export const Fields = styled.View`
  padding: 0 20px;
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

export const ConsentLink = styled.Text`
  font-family: ${theme.fonts.bold};
  font-size: ${RFValue(14)}px;
  color: ${theme.colors.primary};
  text-decoration-line: underline;
  padding: 0 16px 0 72px;
`;
