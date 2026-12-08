import styled from 'styled-components/native';
import theme from '../../../../styles/theme';

export const QuickRepliesWrapper = styled.View`
  flex-direction: row;
  flex-wrap: wrap;
  gap: 8px;
  padding: 8px 16px;
`;

// Dims slightly when pressed instead of almost vanishing (A-6).
export const Chip = styled.TouchableOpacity.attrs({activeOpacity: 0.7})`
  border: 1px solid ${theme.colors.brand};
  border-radius: 100px;
  padding: 8px 16px;
  background-color: #ffffff;
`;

export const ChipText = styled.Text`
  font-family: ${theme.fonts.bold};
  font-size: 14px;
  color: #2e7d32;
`;
