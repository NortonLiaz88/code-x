import {RFValue} from 'react-native-responsive-fontsize';
import styled from 'styled-components/native';
import theme from '../../../../styles/theme';

export const MotivationWrapper = styled.View`
  margin-top: 20px;
  margin-bottom: 20px;
  padding: 20px;
  border-radius: 24px;

  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  border-color: #eee;
  border-width: 2px;
  padding: 24px 8px;
`;

export const TextMotivation = styled.Text`
  font-family: ${theme.fonts.regular};
  font-size: ${RFValue(14)}px;
  color: #212121;
  flex: 3;
  margin-left: 16px;
`;
