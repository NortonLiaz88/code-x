import React = require('react');
import {useCallback, useEffect, useState} from 'react';
import {Platform, Pressable, StyleSheet, View} from 'react-native';
import IonIcon from 'react-native-vector-icons/Ionicons';
import AudioRecorderPlayer from 'react-native-audio-recorder-player';
import MaskedView from '@react-native-masked-view/masked-view';
import {
  heightPercentageToDP as hp,
  widthPercentageToDP as wp,
} from 'react-native-responsive-screen';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import {Message, MessageStatus} from '../../../../models/message';
import {MessageWrapper} from './styles';
import {WaveForm} from '../WaveForm';
import {ResendButton} from '../TextMessage/styles';
import {ArrowRotateRight} from 'iconsax-react-native';
import {useAudioRecorder} from '../../hooks/useAudioRecorder';

const audioRecorderPlayer = new AudioRecorderPlayer();

export interface AudioMessageProps {
  item: Message;
  currentUser: string;
}

export const AudioMessageComponent: React.FC<AudioMessageProps> = ({
  currentUser,
  item,
}) => {
  const currentUserStatus = item.author.id === currentUser;

  const [playingAudio, setPlayingAudio] = useState(false);
  const [currentPath, setCurrentPath] = useState('');
  const [currentTime, setCurrentTime] = useState(0);
  const [audio, setAudio] = useState({});

  const panX = useSharedValue(0);

  const {handleResendAudio} = useAudioRecorder();

  useEffect(() => {
    if (item?.uri) {
      setCurrentPath(item.uri);
    }
    return () => {
      setCurrentPath('');
      setCurrentTime(0);
      setPlayingAudio(false);
    };
  }, [item.uri]);

  const onStartPlay = async () => {
    let uri = item?.uri;
    if (audio) {
      await onStopPlay();
    }
    if (Platform.OS === 'ios') {
      const arr = item?.uri!.split('/');
      if (arr!.length > 0) {
        uri = arr![arr!.length - 1];
      }
    }

    const msg = await audioRecorderPlayer.startPlayer(uri);

    await audioRecorderPlayer.seekToPlayer(currentTime);
    setAudio(msg);
    audioRecorderPlayer.addPlayBackListener(async e => {
      setAudio(currentPath);
      setPlayingAudio(true);
      console.log('DURATION, POSITION ==>', e.duration, e.currentPosition);
      if (currentPath === item.uri) {
        setCurrentTime(e.currentPosition);
        if (e.duration === e.currentPosition) {
          setPlayingAudio(false);
          setCurrentTime(0);
          finishProgress();
          audioRecorderPlayer.stopPlayer();
          audioRecorderPlayer.removePlayBackListener();
          panX.value = 0;
        } else {
          setPlayingAudio(true);
        }
      } else if (e.duration === e.currentPosition) {
        console.log('CAIU NO FINISH');
        setPlayingAudio(false);
        setCurrentTime(0);
        finishProgress();
        audioRecorderPlayer.stopPlayer();
        audioRecorderPlayer.removePlayBackListener();
        panX.value = 0;
      } else {
        setCurrentTime(0);
        audioRecorderPlayer.stopPlayer();
        audioRecorderPlayer.removePlayBackListener();
        finishProgress();
        panX.value = 0;
      }
    });
  };

  const updateProgress = useCallback(() => {
    'worklet';

    console.log('IS PLAYING AUDIO', playingAudio);
    if (playingAudio) {
      console.log('ITEM ==>', item);
      console.log('CURRENT TIME ==>', currentTime);

      const currentValue =
        Math.floor(currentTime * wp(35)) / item.metadata!.duration;
      panX.value = currentValue;
    } else {
      panX.value = 0;
    }
  }, [currentTime, item, panX, playingAudio]);

  const finishProgress = useCallback(() => {
    'worklet';
    panX.value = 0;
  }, [panX]);

  useEffect(() => {
    'worklet';

    let isMounted = true;
    if (isMounted) {
      updateProgress();
    }
    // return () => {
    //   isMounted = false;
    //   setCurrentTime(0);
    // };
  }, [currentTime]);

  const onStopPlay = () => {
    audioRecorderPlayer.stopPlayer();
    audioRecorderPlayer.removePlayBackListener();
    setPlayingAudio(false);
  };

  const onPausePlay = () => {
    audioRecorderPlayer.stopPlayer();
    audioRecorderPlayer.removePlayBackListener();
    setPlayingAudio(false);
  };

  const pauseAudio = () => {
    if (currentPath.length > 0 && playingAudio) {
      onPausePlay();
      setPlayingAudio(false);
    }
  };

  const maskAnimatedStyle = useAnimatedStyle(() => {
    return {
      width: panX.value,
    };
  });

  return (
    <MessageWrapper isAuthor={currentUserStatus}>
      {item?.status === MessageStatus.Failed && (
        <ResendButton onPress={() => handleResendAudio(item)}>
          <ArrowRotateRight size="18" color="#fff" variant="Outline" />
        </ResendButton>
      )}
      <View
        style={
          !currentUserStatus
            ? [styles.messageItem, {borderBottomLeftRadius: 0}]
            : [
                styles.messageItem,
                {backgroundColor: '#009feb'},
                {
                  borderBottomRightRadius: 0,
                  marginLeft: 8
                },
              ]
        }>
        <View style={styles.messageItemInnerWrapper}>
          {!playingAudio ? (
            <IonIcon
              name="play"
              onPress={() => {
                onStartPlay();
              }}
              size={32}
            />
          ) : (
            <IonIcon name="pause" size={32} onPress={() => pauseAudio()} />
          )}

          <MaskedView
            style={styles.maskedView}
            maskElement={<WaveForm samples={item.metadata?.decibels} />}>
            <Animated.View style={[styles.messageAudio, maskAnimatedStyle]} />
            <View
              style={{
                flex: 1,
                backgroundColor: '#fff',
              }}
            />
          </MaskedView>
        </View>
      </View>
    </MessageWrapper>
  );
};

const styles = StyleSheet.create({
  maskedView: {
    flexDirection: 'column',
    justifyContent: 'center',
    marginStart: 4,
    // height: '100%',
    width: wp('60'),
  },
  messageAudio: {
    position: 'absolute',
    zIndex: 1,
    left: 0,
    bottom: 0,
    top: 0,
    backgroundColor: '#1E2137',
    display: 'flex',
    // alignItems: 'center',
    // justifyContent: 'center',
    height: hp('5'),
  },
  messageItemInnerWrapper: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'flex-start',
    padding: 4,
  },
  messageItem: {
    backgroundColor: '#eee',
    alignItems: 'flex-start',
    justifyContent: 'flex-start',
    padding: 4,
    borderRadius: 28,
    marginBottom: 2,
  },
  messageTime: {
    marginLeft: 10,
  },
  messageStyle: {
    position: 'absolute',
    zIndex: 1,
    left: 0,
    bottom: 0,
    top: 0,
    backgroundColor: '',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 200,
  },
  animatedStyle: {
    flexDirection: 'column',
    justifyContent: 'center',
    height: '100%',
    width: 150,
  },
});

export const WaveStyles = StyleSheet.create({
  waveContainer: {
    flexDirection: 'row',
    marginTop: '3%',
    marginRight: '4%',
    marginLeft: '5%',
    borderRadius: 5,
    width: 200,
  },
  playBar: {
    height: 5,
    borderRadius: 5,
    backgroundColor: 'tomato',
  },
  wave: {
    borderRadius: 4,
    marginRight: 2,
    height: 20,
    backgroundColor: 'tomato',
  },
});
