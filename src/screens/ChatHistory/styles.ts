import {StyleSheet} from 'react-native';
import styled from 'styled-components/native';
import theme from '../../styles/theme';
import {Touchable} from '../../components/Touchable';

export const ScreenWrapper = styled.View`
  flex: 1;
  background-color: ${theme.colors.ground};
`;

export const ListContent = StyleSheet.create({
  list: {padding: theme.spacing.l},
}).list;

export const MessageStyle = StyleSheet.create({
  text: {
    ...theme.type.body,
    color: theme.colors.text,
    textAlign: 'center',
    paddingVertical: 24,
    paddingHorizontal: 16,
  },
}).text;

export const RetryButton = styled(Touchable)`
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
