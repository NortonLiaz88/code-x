import {RFValue} from 'react-native-responsive-fontsize';
import styled from 'styled-components/native';
import theme from '../../styles/theme';

export const Message = styled.Text`
  color: #212121;
  font-family: ${theme.fonts.regular};
  font-size: ${RFValue(16)}px;
  line-height: ${RFValue(24)}px;
  margin-bottom: 24px;
`;
