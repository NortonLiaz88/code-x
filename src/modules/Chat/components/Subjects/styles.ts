import {heightPercentageToDP as hp, widthPercentageToDP} from 'react-native-responsive-screen';
import styled from 'styled-components/native';

interface Props {
  type: 'SHORT' | 'LONG';
  color: string;
}

interface TextProps {
  color?: string;
}

export const Wrapper = styled.TouchableOpacity<Props>`
  border-radius: 24px;
  width: 100%;
  height: ${hp(13.8)}px;

  padding: 24px;
  justify-content: center;
  align-items: center;
  background-color: #d06dff;

  background-color: ${props => props.color};
`;

export const CardTitleWrapper = styled.View`
  flex-direction: row;
`;

export const CardTitle = styled.Text<TextProps>`
  color: #050616;
  font-size: 20px;
  font-style: normal;
  font-weight: 700;
  line-height: 28px; /* 140% */
  color: ${props => (props.color ? props.color : '#050616')};
`;

export const CardSubtile = styled.Text<TextProps>`
  color: #050616;
  font-size: 18px;
  font-style: normal;
  font-weight: 600;
  line-height: 28px; /* 155.556% */
  text-transform: capitalize;
  color: ${props => (props.color ? props.color : '#050616')};

`;
