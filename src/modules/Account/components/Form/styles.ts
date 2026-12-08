import {RFValue} from 'react-native-responsive-fontsize';
import styled from 'styled-components/native';
import theme from '../../../../styles/theme';

export const FormWrapper = styled.ScrollView``;

export const Form = styled.View`
  width: 100%;
  margin-top: 64px;
  margin-bottom: 16px;
  padding: 0 24px;
`;

export const FormSectionTitle = styled.Text`
  color: #212121;
  font-family: ${theme.fonts.medium};
  font-size: ${RFValue(14)}px;
  line-height: ${RFValue(16)}px;
  margin-bottom: 18px;
  margin-top: 18px;
`;

export const FormSection = styled.Text`
  color: #212121;
  font-family: ${theme.fonts.bold};
  font-size: 20px;
  line-height: 22px;
`;

export const InputsWrapper = styled.View`
  margin-top: 24px;
`;

export const Footer = styled.View`
  padding: 0 24px;
  /* background: tomato; */
  justify-content: flex-end;
`;

export const Hint = styled.Text`
  color: #616161;
  font-family: ${theme.fonts.regular};
  font-size: ${RFValue(12)}px;
  margin-top: -10px;
  margin-bottom: 14px;
`;

export const SwitchRow = styled.View`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  margin-bottom: 18px;
`;

export const SwitchText = styled.View`
  flex: 1;
  margin-right: 16px;
`;

export const SwitchLabel = styled.Text`
  color: #212121;
  font-family: ${theme.fonts.medium};
  font-size: ${RFValue(14)}px;
  line-height: ${RFValue(18)}px;
`;

export const SwitchHint = styled.Text`
  color: #616161;
  font-family: ${theme.fonts.regular};
  font-size: ${RFValue(12)}px;
  line-height: ${RFValue(16)}px;
  margin-top: 2px;
`;
