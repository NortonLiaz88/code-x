import {RFValue} from 'react-native-responsive-fontsize';
import {widthPercentageToDP} from 'react-native-responsive-screen';
import styled from 'styled-components/native';
import theme from '../../../../styles/theme';

export const DetailsWrapper = styled.View`
  background-color: #fff;
  align-items: center;
  justify-content: center;
  border-bottom: 1px solid #eeeeee;
`;

export const ProfileImageWrapper = styled.View`
  width: ${widthPercentageToDP(20)}px;
  height: ${widthPercentageToDP(20)}px;
  border-radius: ${widthPercentageToDP(20)}px;
  justify-content: center;
  align-items: center;
  background-color: ${theme.colors.tint};
`;

export const Initial = styled.Text`
  font-family: ${theme.fonts.extraBold};
  font-size: ${RFValue(30)}px;
  color: ${theme.colors.primary};
`;

export const UsernameWrapper = styled.View`
  justify-content: center;
  align-items: center;

  margin-top: ${RFValue(10)}px;
`;

export const Username = styled.Text`
  font-family: ${theme.fonts.bold};
  font-size: ${RFValue(20)}px;
  color: #212121;
`;

export const Since = styled.Text`
  font-family: ${theme.fonts.bold};
  font-size: ${RFValue(14)}px;
  color: #212121;
`;
