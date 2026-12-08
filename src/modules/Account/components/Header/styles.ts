import {RFValue} from 'react-native-responsive-fontsize';
import styled from 'styled-components/native';
import theme from '../../../../styles/theme';

export const HeaderWrapper = styled.View`
  flex-direction: row;
  justify-content: space-between;
  margin-bottom: 34px;
`;

export const HeaderTitle = styled.Text`
  font-family: ${theme.fonts.bold};
  font-size: ${RFValue(16)}px;
  color: #212121;
`;
