import styled from 'styled-components/native';
import {RFValue} from 'react-native-responsive-fontsize';
import {widthPercentageToDP as wp} from 'react-native-responsive-screen';
import theme from '../../styles/theme';

export const BubbleWrapper = styled.View`
  border: 2px solid #eee;
  padding: 8px 32px;
  border-radius: 16px;
  max-width: ${wp(55)}px;
  background: #fafafa;
`;

export const BubbleText = styled.Text`
  font-family: ${theme.fonts.bold};
  font-size: ${RFValue(18)}px;
  color: #212121;
`;
