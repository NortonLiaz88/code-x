import React from 'react';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {AudioButtonWrapper, RecordButton, Wrapper} from './styles';
import {useAudioRecorder} from '../../hooks/useAudioRecorder';

interface Props {
  disabled?: boolean;
}

export const AudioButton: React.FC<Props> = ({disabled}) => {
  const {handleRecordAudio, handleStopRecordAudio, recording} =
    useAudioRecorder();

  return (
    <Wrapper
      style={{
        shadowColor: recording ? '#C5F365' : '#46b4f8',
        shadowOffset: {
          width: 0,
          height: 4,
        },
        shadowOpacity: 0.22,
        shadowRadius: 35,
        elevation: 10,
        borderRadius: 100,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <RecordButton
        style={{opacity: disabled ? 0.6 : 1}}
        disabled={disabled}
        onLongPress={handleRecordAudio}
        onPressOut={handleStopRecordAudio}
        delayLongPress={200}>
        <AudioButtonWrapper
          colors={['#4CBBFF', '#006DBC']}
          locations={[0.21, 0.73]}
          useAngle={true}
          angle={140}>
          <Icon name="keyboard-voice" size={40} color={'#fff'} />
        </AudioButtonWrapper>
      </RecordButton>
    </Wrapper>
  );
};
