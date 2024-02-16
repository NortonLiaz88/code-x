import styled from 'styled-components/native';
import {widthPercentageToDP as wp} from 'react-native-responsive-screen';

export const ChatWrapper = styled.View`
  /* flex: 1; */
  background-color: #121320;
  justify-content: flex-start;
  height: 100%;
  /* padding: 0 24px; */
`;

export const HeaderWrapper = styled.View`
  justify-content: space-between;
  align-items: center;
  flex-direction: row;
  padding: 8px 24px;

  margin-top: 16px;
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

export const HeaderTitle = styled.Text`
  color: #fff;

  text-align: center;
  font-size: 20px;
  font-style: normal;
  font-weight: 800;
  line-height: 22px;
  letter-spacing: 1px;
`;

export const MessageList = styled.FlatList`
  padding-top: 16px;
  padding-bottom: 16px;
`;

export const SubjectListWrapper = styled.View`
  justify-content: center;
  align-items: center;
  flex: 3;
  flex-direction: row;
  flex-wrap: wrap;

  gap: 16px;

  margin-top: 16px;
  margin-bottom: 40px;
`;

export const KeyboardAvoidingViewContainer = styled.KeyboardAvoidingView`
  flex: 1;
`;
