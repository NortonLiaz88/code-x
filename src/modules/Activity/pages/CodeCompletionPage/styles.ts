import {heightPercentageToDP} from 'react-native-responsive-screen';
import styled from 'styled-components/native';

export const PageWrapper = styled.ScrollView`
  flex: 1;
  background-color: white;
`;

export const Wrapper = styled.View`
  height: ${heightPercentageToDP(25)}px;
  margin-bottom: ${heightPercentageToDP(3)}px;
`;

export const ButtonWrapper = styled.View`
  flex: 1;
  justify-content: flex-end;
`;

export const StepperWrapper = styled.View``;
