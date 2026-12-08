import {getStatusBarHeight} from 'react-native-iphone-x-helper';
import {RFValue} from 'react-native-responsive-fontsize';
import styled from 'styled-components/native';
import theme from '../../styles/theme';

export const Container = styled.View`
  background-color: #fff;
  justify-content: space-between;
  height: 100%;
  padding: 16px 0px;
`;

export const Header = styled.View`
  margin-top: ${getStatusBarHeight() + 31}px;
  width: 100%;

  flex-direction: row;
  justify-content: space-between;
  align-items: center;

  padding: 0 12px;
`;

export const Steps = styled.View`
  flex-direction: row;
  align-items: center;
`;

export const TitleWrapper = styled.View`
  padding: 0 24px;
  margin-top: 48px;
`;

export const Title = styled.Text`
  color: #212121;
  font-family: ${theme.fonts.bold};
  font-size: ${RFValue(28)}px;
  padding: 16px;

  margin-bottom: 16px;
`;

export const SubTitle = styled.Text`
  color: #212121;
  font-family: ${theme.fonts.bold};
  font-size: ${RFValue(15)}px;
  line-height: ${RFValue(25)}px;
`;

export const Form = styled.View`
  width: 100%;
  margin-top: 64px;
  margin-bottom: 16px;
  padding: 0 24px;
`;

export const FormSection = styled.Text`
  color: #212121;
  font-family: ${theme.fonts.bold};
  font-size: 20px;
  line-height: 22px;
`;

export const InputsWrapper = styled.View`
  margin-top: 24px;
`;

export const Footer = styled.View`
  padding: 0 24px;
  /* background: tomato; */
  justify-content: flex-end;
`;
