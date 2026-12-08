import styled from 'styled-components/native';
import theme from '../../../../styles/theme';

export const ChoiceTexts = styled.View`
  flex: 1;
  gap: 2px;
`;

export const ChoiceHint = styled.Text`
  font-family: ${theme.fonts.regular};
  font-size: 14px;
  line-height: 20px;
  color: ${theme.colors.muted};
`;
