import styled from 'styled-components/native';
import theme from '../../styles/theme';
import {RFValue} from 'react-native-responsive-fontsize';

export const HeaderWrapper = styled.View`
  background-color: ${theme.colors.primary};
  padding: 24px 8px;
  flex-direction: row;
`;

export const ContentWrapper = styled.View`
  flex: 1;
  flex-direction: row;
  justify-content: center;
  align-items: center;
`;

export const Content = styled.Text`
  font-size: ${RFValue(14)}px;
  color: ${theme.colors.onPrimary};
  margin-left: 8px;
  font-weight: bold;
`;
