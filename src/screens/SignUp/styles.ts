import {RFValue} from 'react-native-responsive-fontsize';
import styled from 'styled-components/native';
import theme from '../../styles/theme';

export const Wrapper = styled.KeyboardAvoidingView`
  flex: 1;
  background-color: #fff;
  padding-top: 16px;
  padding-bottom: 16px;
`;

export const Content = styled.ScrollView`
  flex: 1;
`;

export const Fields = styled.View`
  padding: 0 24px;
  row-gap: 16px;
`;

export const Options = styled.View`
  padding: 0 24px;
  row-gap: 16px;
`;

export const Hint = styled.Text`
  font-family: ${theme.fonts.regular};
  font-size: ${RFValue(14)}px;
  color: #616161;
  padding: 0 24px;
  margin-top: 8px;
`;

export const ErrorText = styled.Text`
  font-family: ${theme.fonts.regular};
  font-size: 12px;
  color: #e71e42;
  padding: 8px 24px 0;
`;

export const ButtonWrapper = styled.View`
  padding: 16px 16px 0;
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
