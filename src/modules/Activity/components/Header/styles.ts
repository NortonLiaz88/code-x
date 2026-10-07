import {widthPercentageToDP} from 'react-native-responsive-screen';
import styled from 'styled-components/native';

export const Container = styled.View`
  align-items: center;
  padding: 20px;
  background-color: #fff;
`;

export const TopicWrapper = styled.View`
  flex-direction: row;
  justify-content: space-around;
  align-items: center;
`;

export const LogoImageWrapper = styled.View`
  width: ${widthPercentageToDP(30)};
  height: ${widthPercentageToDP(30)};
  /* background-color: tomato; */
  justify-content: center;
  align-items: center;
`;
