import styled from 'styled-components/native';
import {
  heightPercentageToDP as hp,
  widthPercentageToDP as wp,
} from 'react-native-responsive-screen';


export const InterviewWrapper = styled.View`
  flex-direction: row;
  justify-content: space-between;
  padding: 16px;
`;

export const InterviewImageWrapper = styled.View`
  width: 140px;
  height: 140px;
  /* background-color: tomato; */
  justify-content: center;
  align-items: center;
`;
