import {RFValue} from 'react-native-responsive-fontsize';
import styled from 'styled-components/native';
import theme from '../../../../styles/theme';

export const CourseDetailsWrapper = styled.View`
  background-color: #fff;
  align-items: center;
  justify-content: center;
  border-bottom: 1px solid #eeeeee;
  flex-direction: row;

  justify-content: space-around;
  margin-top: 12px;

  border-right-color: #212121;
  border-right-width: 2px;
`;

export const CourseDetailItem = styled.View`
  margin-left: 10px;
  justify-content: center;
  align-items: center;
`;

export const CourseDetailContent = styled.View`
  flex-direction: row;
  /* align-items: center; */
`;

export const CourseDetailTitle = styled.Text`
  font-family: ${theme.fonts.bold};
  font-size: ${RFValue(18)}px;
  color: #212121;
`;

export const CourseDetailSubtitle = styled.Text`
  font-family: ${theme.fonts.medium};
  font-size: ${RFValue(18)}px;
  color: #212121;

  margin-right: 8px;
`;
