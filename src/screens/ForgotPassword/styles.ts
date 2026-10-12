import {RFValue} from 'react-native-responsive-fontsize';
import styled from 'styled-components/native';

export const Message = styled.Text`
  color: #212121;
  font-family: 'Nunito-Regular';
  font-size: ${RFValue(16)}px;
  line-height: ${RFValue(24)}px;
  margin-bottom: 24px;
`;
