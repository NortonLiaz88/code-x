import {RFValue} from 'react-native-responsive-fontsize';
import styled from 'styled-components/native';

export const HeaderWrapper = styled.View`
  flex-direction: row;
  justify-content: space-between;
  margin-bottom: 34px;
`;

export const HeaderTitle = styled.Text`
  font-family: 'Nunito-Bold';
  font-size: ${RFValue(16)}px;
  color: #212121;
`;
