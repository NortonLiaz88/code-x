import styled from 'styled-components/native';
import LinearGradient from 'react-native-linear-gradient';

interface Props {
  recording: boolean;
}

export const Wrapper = styled.View``;

export const AudioButtonWrapper = styled(LinearGradient).attrs({
  colors: ['#4CBBFF', '#006DBC'],
  locations: [0.21, 0.73],
})`
  width: 70.8px;
  height: 70.8px;
  border-radius: 100px;
  /* transform: rotate(60deg); */

  justify-content: center;
  align-items: center;
`;

export const RecordButton = styled.TouchableOpacity``;
