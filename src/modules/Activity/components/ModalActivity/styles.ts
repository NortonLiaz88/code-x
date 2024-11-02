import {RFValue} from 'react-native-responsive-fontsize';
import styled from 'styled-components/native';

export const Background = styled.ImageBackground`
  flex: 1;
  align-items: center;
  justify-content: center;
  padding: 20px;
`;

export const Title = styled.Text`
  font-family: 'PlusJakartaSans-Bold';
  font-size: 24px;
  color: #fff;
`;

export const SubTitle = styled.Text`
  font-family: 'PlusJakartaSans-Regular';
  font-size: 14px;
  opacity: 0.6;
  color: #fff;
`;

export const Description = styled.Text`
  font-family: 'PlusJakartaSans-Regular';
  font-size: 16px;
  color: #fff;
`;

export const XpWrapper = styled.View`
  border-radius: 14.5px;
  border: 1px solid #74c931;
  padding: 2px 16px;
  align-items: center;
  justify-content: center;
`;

export const XpTitle = styled.Text`
  color: #74c931;
  text-align: center;

  font-family: 'PlusJakartaSans-Bold';
  font-size: 14px;
  line-height: ${RFValue(19.6)}px; /* 19.6px */
  letter-spacing: -0.28px;
  text-align: center;
  vertical-align: middle;
`;
