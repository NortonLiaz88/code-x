import {RFValue} from 'react-native-responsive-fontsize';
import styled from 'styled-components/native';
import theme from '../../../../styles/theme';

interface Props {
  active: boolean;
}

export const SlotWrapper = styled.View`
  margin-bottom: 26px;
`;

export const SlotTitle = styled.Text`
  font-family: ${theme.fonts.bold};
  font-size: ${RFValue(16)}px;
  color: #212121;
`;

export const SlotSubtile = styled.Text`
  font-family: ${theme.fonts.regular};
  font-size: ${RFValue(12)}px;
  color: #212121;
  max-width: 200px;
`;

export const Slot = styled.View<Props>`
  flex-direction: row;
  justify-content: space-around;
  padding: 16px;
  background-color: #f5f5f5;
  margin-top: 8px;
  border-radius: 26px;
  border-width: 3px;

  background-color: ${({active}) => (active ? '#E6FFEF' : '#fff')};
  border-color: ${({active}) => (active ? '#12D18E' : '#F0F0F0')};
`;

export const SlotContentWrapper = styled.View`
  flex-direction: column;
`;
