import {RFValue} from 'react-native-responsive-fontsize';
import {widthPercentageToDP} from 'react-native-responsive-screen';
import styled from 'styled-components/native';
import theme from '../../../../styles/theme';

export const Container = styled.ScrollView`
  padding: 24px;
  /* 
  padding-bottom: ${widthPercentageToDP(20)}px; */
`;

export const Title = styled.Text`
  font-family: ${theme.fonts.bold};
  color: #212121;
  font-size: ${RFValue(22)}px;
`;

export const ItemWrapper = styled.View`
  flex-direction: row;
  justify-content: space-around;
  align-items: flex-start;

  margin-top: 16px;
`;

export const ConsecutiveDaysWrapper = styled.View`
  margin-top: 16px;
  flex-direction: row;
  justify-content: space-around;
  align-items: center;
  border-width: 2px;
  border-color: #eeee;
  border-radius: 24px;
  padding: 16px;
`;

export const ConsecutiveDaysContent = styled.View`
  justify-content: center;
  align-items: center;
  gap: 16px;
`;

export const ItemContent = styled.View`
  justify-content: center;
  align-items: center;
  gap: 16px;
  width: 45%;

  border-width: 2px;
  border-color: #eeee;
  border-radius: 24px;
  padding: 16px;

  text-align: center;
`;

export const ConsecutiveDaysContentTitle = styled.Text`
  font-family: ${theme.fonts.medium};
  color: #212121;
  font-size: ${RFValue(20)}px;
`;

export const ConsecutiveDaysContentSubTitle = styled.Text`
  font-family: ${theme.fonts.medium};
  color: #212121;
  font-size: ${RFValue(12)}px;
`;

export const ItemContentTitle = styled.Text`
  font-family: ${theme.fonts.medium};
  color: #212121;
  font-size: ${RFValue(18)}px;
`;

export const ItemContentSubTitle = styled.Text`
  font-family: ${theme.fonts.regular};
  color: #212121;
  font-size: ${RFValue(14)}px;

  text-align: center;
`;
