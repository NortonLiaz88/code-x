import styled from 'styled-components/native';
import theme from '../../styles/theme';

export const ChatWrapper = styled.View`
  flex: 1;
  background-color: #ffffff;
`;

export const HeaderWrapper = styled.View`
  justify-content: space-between;
  align-items: center;
  flex-direction: row;
  padding: 16px 8px;

  background-color: ${theme.colors.primary};
`;

export const BackButton = styled.TouchableOpacity`
  border-radius: 23.5px;
  border: 1px solid rgba(255, 255, 255, 0.29);
  width: 40px;
  height: 40px;
  align-items: center;
  justify-content: center;
  backdrop-filter: blur(20px);
`;

export const SizedBox = styled.View`
  width: 40px;
  height: 40px;
`;

export const HeaderText = styled.View`
  flex: 1;
  margin: 0 12px;
  align-items: center;
`;

export const HeaderTitle = styled.Text`
  color: #fff;
  font-family: ${theme.fonts.bold};

  text-align: center;
  font-size: 20px;
  line-height: 22px;
  letter-spacing: 1px;
`;

// What the student came to do, under the conversation's title.
export const HeaderSubtitle = styled.Text`
  margin-top: 2px;
  color: #fff;
  font-family: ${theme.fonts.regular};
  font-size: 13px;
`;

export const MessageList = styled.FlatList`
  padding-top: 16px;
  padding-bottom: 16px;
`;

export const KeyboardAvoidingViewContainer = styled.KeyboardAvoidingView`
  flex: 1;
`;

export const AvatarWrapper = styled.View`
  width: 32px;
  height: 32px;
  /* background-color: tomato; */
  justify-content: center;
  align-items: center;
  border-radius: 32px;
`;

export const HeaderActions = styled.View`
  flex-direction: row;
  gap: 16px;
`;

// A calm, steady notice: no colour alarm, no animation.
export const OfflineNotice = styled.Text`
  margin: 8px 16px 0;
  padding: 8px 12px;
  border-radius: 12px;
  background-color: #f2f2f7;
  color: #2c2c2e;
  font-size: 14px;
  font-family: ${theme.fonts.regular};
`;
