import styled from 'styled-components/native';
import theme from '../../../../styles/theme';

export const FormWrapper = styled.ScrollView`
  flex: 1;
  background-color: ${theme.colors.ground};
`;

export const Section = styled.View`
  gap: 8px;
  margin-bottom: 16px;
`;

export const SectionTitle = styled.Text`
  font-family: ${theme.fonts.extraBold};
  font-size: 14px;
  line-height: 20px;
  color: ${theme.colors.muted};
  margin: 0 4px;
`;

// The white card the fields sit in; each field keeps its own margin.
export const Card = styled.View`
  padding: 16px 16px 0;
  border-radius: ${theme.radii.card}px;
  border: 1px solid ${theme.colors.line};
  background-color: ${theme.colors.surface};
`;

export const Footer = styled.View`
  margin-top: 8px;
  margin-bottom: 24px;
`;
