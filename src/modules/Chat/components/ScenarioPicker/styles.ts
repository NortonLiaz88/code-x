import styled from 'styled-components/native';

export const PickerWrapper = styled.View`
  gap: 8px;
  padding: 8px 16px;
`;

export const PickerTitle = styled.Text`
  font-family: 'Nunito-Bold';
  font-size: 16px;
  color: #2c2c2e;
`;

// Same green outline as the quick replies, one choice per row.
export const Choice = styled.TouchableOpacity`
  flex-direction: row;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  border: 1px solid #60b761;
  border-radius: 16px;
  background-color: #ffffff;
`;

export const ChoiceText = styled.Text`
  font-family: 'Nunito-Bold';
  font-size: 15px;
  color: #2e7d32;
`;
