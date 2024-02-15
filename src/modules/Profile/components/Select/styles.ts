import {RFValue} from 'react-native-responsive-fontsize';
import styled, {css} from 'styled-components/native';

interface Props {
  active: boolean;
}

export const SelectWrapper = styled.ScrollView`
  padding: 0 24px;
`;

export const SelectButton = styled.TouchableOpacity<Props>`
  border-radius: 24px;
  padding: 12px 20px;

  ${({active}) =>
    active &&
    css`
      border: 4px solid #60b761;
      background-color: #60b76117;
    `}

  ${({active}) =>
    !active &&
    css`
      border: 2px solid #eeeeee;
    `}
`;

export const SelectText = styled.Text`
  font-family: 'Nunito-Bold';
  font-size: ${RFValue(18)}px;
  color: #212121;
`;
