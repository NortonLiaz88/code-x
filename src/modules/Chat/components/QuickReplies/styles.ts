import styled from 'styled-components/native';
import theme from '../../../../styles/theme';

// Under the tutor's answer, lined up with its bubble (past Logi).
export const QuickRepliesWrapper = styled.View`
  flex-direction: row;
  flex-wrap: wrap;
  gap: 8px;
  padding: 4px 16px 8px 52px;
`;

// Dims slightly when pressed instead of almost vanishing (A-6).
export const Chip = styled.TouchableOpacity.attrs({activeOpacity: 0.7})`
  min-height: 48px;
  justify-content: center;
  border: 1px solid #a5d6a7;
  border-radius: 24px;
  padding: 4px 16px;
  background-color: ${theme.colors.surface};
`;

export const ChipText = styled.Text`
  font-family: ${theme.fonts.bold};
  font-size: 15px;
  color: ${theme.colors.primary};
`;
