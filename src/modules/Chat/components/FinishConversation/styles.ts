import styled from 'styled-components/native';
import {RFValue} from 'react-native-responsive-fontsize';

export const FinishWrapper = styled.View`
  border-radius: 32px;
  background: #191a28;
  align-items: center;
  justify-content: center;

  padding: 24px;
  width: 100%;
  /* depth/4 */
  /* box-shadow: 0px 64px 64px -48px rgba(31, 47, 70, 0.12); */
`;

export const Title = styled.Text`
  color: #fff;

  text-align: center;
  font-family: PlusJakartaSans-Bold;
  font-size: ${RFValue(41)}px;
  line-height: ${RFValue(56)}px; /* 136.585% */
  letter-spacing: -0.82px;

  margin-bottom: 32px;
`;

export const Message = styled.Text`
  color: #fff;

  text-align: center;
  font-family: PlusJakartaSans-Medium;
  font-size: ${RFValue(16)}px;
  line-height: ${RFValue(24)}px; /* 150% */
  margin-bottom: 32px;
`;

export const ButtonWrapper = styled.View`
  width: 100%;
  margin-bottom: 28px;
`;
