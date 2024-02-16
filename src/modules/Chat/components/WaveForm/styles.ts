import styled from 'styled-components/native';
import {Dimensions} from 'react-native';
import {
  widthPercentageToDP as wp,
  heightPercentageToDP as hp,
} from 'react-native-responsive-screen';

export interface WaverBarProps {
  barHeight: number;
}

export const WaveContainer = styled.View`
  flex-direction: row;
  /* padding-right: 4px;
  padding-left: 4px; */

  border-radius: 5px;
  transform: rotate(180deg);

  align-items: center;
  padding: 0 16px;
  /* background-color: tomato; */
`;

export const PlayerBar = styled.View`
  height: 5px;
  border-radius: 5px;
  width: ${wp(60)}px;
  background-color: tomato;
`;

export const WaveBar = styled.View<WaverBarProps>`
  width: 3px;
  border-radius: 4px;
  margin-right: 2px;
  height: ${props => (props.barHeight > 0 ? props.barHeight : 1)}px;
  background-color: #fff;
`;
