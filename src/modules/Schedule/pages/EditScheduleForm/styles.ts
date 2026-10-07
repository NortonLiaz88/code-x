import {RFValue} from 'react-native-responsive-fontsize';
import styled from 'styled-components/native';

export const FormWrapper = styled.ScrollView.attrs({
  contentContainerStyle: {
    alignItems: 'center',
    padding: 16,
  },
})``;

export const InputWrapper = styled.View`
  width: 100%;
`;

export const InlineWrapper = styled.View`
  flex-direction: row;
  justify-content: space-between;
  width: 100%;
`;

export const Section = styled.View`
  width: 100%;
  margin-top: 16px;
  border-top-width: 2px;
  border-top-color: #eeee;
  padding-top: 16px;
  gap: 16px;
`;

export const SectionTitle = styled.Text`
  font-size: ${RFValue(20)}px;
  font-weight: bold;
  color: #212121;
`;

export const Label = styled.Text``;
