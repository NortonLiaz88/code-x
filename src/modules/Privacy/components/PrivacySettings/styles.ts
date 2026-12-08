import {RFValue} from 'react-native-responsive-fontsize';
import styled from 'styled-components/native';
import theme from '../../../../styles/theme';

export const Wrapper = styled.View`
  padding: 24px 24px 32px;
`;

export const SectionTitle = styled.Text`
  color: #212121;
  font-family: ${theme.fonts.bold};
  font-size: ${RFValue(20)}px;
`;

export const Note = styled.Text`
  color: #616161;
  font-family: ${theme.fonts.regular};
  font-size: ${RFValue(14)}px;
  margin: 4px 0 16px;
`;

export const Buttons = styled.View`
  row-gap: 12px;
`;
