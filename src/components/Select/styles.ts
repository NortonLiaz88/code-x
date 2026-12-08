import {RFValue} from 'react-native-responsive-fontsize';
import styled, {css} from 'styled-components/native';
import theme from '../../styles/theme';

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
      border: 4px solid ${theme.colors.brand};
      background-color: ${theme.colors.tint};
    `}

  ${({active}) =>
    !active &&
    css`
      border: 2px solid #eeeeee;
    `}
`;

export const SelectText = styled.Text`
  font-family: ${theme.fonts.bold};
  font-size: ${RFValue(18)}px;
  color: #212121;
`;
