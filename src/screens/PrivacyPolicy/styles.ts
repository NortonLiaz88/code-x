import {RFValue} from 'react-native-responsive-fontsize';
import styled from 'styled-components/native';
import theme from '../../styles/theme';

export const Container = styled.View`
  flex: 1;
  background-color: #fff;
  padding: 16px 0;
`;

export const Title = styled.Text`
  color: #212121;
  font-family: ${theme.fonts.bold};
  font-size: ${RFValue(26)}px;
  padding: 16px 24px 8px;
`;

export const Body = styled.ScrollView.attrs({
  contentContainerStyle: {paddingHorizontal: 24, paddingBottom: 24},
})`
  flex: 1;
`;

export const Heading = styled.Text`
  color: #212121;
  font-family: ${theme.fonts.bold};
  font-size: ${RFValue(18)}px;
  margin-top: 16px;
  margin-bottom: 4px;
`;

export const Paragraph = styled.Text`
  color: #212121;
  font-family: ${theme.fonts.regular};
  font-size: ${RFValue(16)}px;
  line-height: ${RFValue(24)}px;
`;

export const Footer = styled.View`
  padding: 16px 24px 0;
`;
