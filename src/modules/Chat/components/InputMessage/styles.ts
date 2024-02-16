import LinearGradient from 'react-native-linear-gradient';
import styled from 'styled-components/native';

export const InputMessageWrapper = styled.View`
  width: '100%';
  background-color: #f6f6f6;
  padding: 8px;

  flex-direction: row;
  border-top: 4px solid #60b761;

  align-items: center;
  justify-content: space-between;
`;

export const CloseButtonWrapper = styled.View`
  justify-content: center;
  align-items: center;

  border: 1px solid #60b761;
  border-radius: 100px;
  padding: 8px;
`;

export const InputTextMessage = styled.TextInput`
  padding: 14px 24px;
  margin: 0 8px;
  flex: 1;
  color: #212121;
  background-color: #fff;
  border: 1px solid #60b761;
  border-top-right-radius: 32px;
  border-top-left-radius: 32px;

  border-bottom-left-radius: 32px;
  border-bottom-right-radius: 32px;
`;

export const SendButtonWrapper = styled(LinearGradient).attrs({
  colors: ['#4CBBFF', '#006DBC'],
  locations: [0.21, 0.73],
})`
  padding: 16px;
  border-radius: 100px;
  /* transform: rotate(60deg); */

  justify-content: center;
  align-items: center;
`;
