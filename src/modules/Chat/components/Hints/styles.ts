import {heightPercentageToDP, widthPercentageToDP} from 'react-native-responsive-screen';
import styled from 'styled-components/native';

interface Props {
  color: string;
}

export const HintsWrapper = styled.View`
  width: 100%;
  padding-left: 24px;
  margin-bottom: 8px;
`;

export const HintsTitle = styled.Text`
  color: #fff;

  font-size: 16px;
  font-style: normal;
  font-weight: 500;
  line-height: 20.7px; /* 129.375% */
  /* text-transform: capitalize; */
  margin-bottom: 8px;
`;

export const HintList = styled.ScrollView.attrs({horizontal: true})`
  width: 100%;
  padding: 4px;
`;

export const HintCard = styled.View<Props>`
  background-color: ${props => props.color};
  max-width: ${widthPercentageToDP(51)};
  margin-right: 8px;
  border-radius: 28px;
  padding: 12px;
  text-align: center;
  justify-content: center;
  align-items: center;
`;

export const HintCardText = styled.Text`
  color: #050616;
  font-size: 16px;
  font-style: normal;
  font-weight: 500;
  line-height: 24px; /* 150% */
`;
