import styled from 'styled-components/native';
import {RFValue} from 'react-native-responsive-fontsize';
import theme from '../../../../styles/theme';

export const Wrapper = styled.View`
  flex: 1;
  align-items: center;
  background-color: #fff;
  padding-top: 24px;
  padding-bottom: 16px;
`;

export const TitleWrapper = styled.View`
  justify-content: center;
  align-items: center;
  width: 80%;
  text-align: center;
`;

export const Title = styled.Text`
  font-family: ${theme.fonts.bold};
  font-size: ${RFValue(32)}px;
  color: ${theme.colors.primary};
  margin-bottom: 16px;
`;

export const SubTitle = styled.Text`
  font-family: ${theme.fonts.bold};
  font-size: ${RFValue(20)}px;
  color: #616161;
  text-align: center;
`;

export const ButtonWrapper = styled.View`
  flex: 1;
  width: 90%;
  justify-content: flex-end;
  align-items: center;
`;

export const LogoImageWrapper = styled.View`
  width: 240px;
  height: 240px;
  /* background-color: tomato; */
  justify-content: center;
  align-items: center;
`;
