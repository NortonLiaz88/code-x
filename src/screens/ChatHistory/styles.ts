import {StyleSheet} from 'react-native';
import styled from 'styled-components/native';
import theme from '../../styles/theme';

export const ScreenWrapper = styled.View`
  flex: 1;
  background-color: ${theme.colors.ground};
`;

export const ListContent = StyleSheet.create({
  list: {padding: theme.spacing.l},
}).list;

export const EmptyText = styled.Text`
  font-family: ${theme.fonts.regular};
  font-size: 16px;
  line-height: 24px;
  color: ${theme.colors.text};
  text-align: center;
  padding: 24px 16px;
`;

export const RetryButton = styled.TouchableOpacity`
  align-self: center;
  min-height: 48px;
  justify-content: center;
  padding: 0 24px;
  border-radius: 24px;
  background-color: ${theme.colors.tint};
`;

export const RetryText = styled.Text`
  font-family: ${theme.fonts.extraBold};
  font-size: 16px;
  color: ${theme.colors.primary};
`;
