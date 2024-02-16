import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {Keyboard, PermissionsAndroid, Platform, Vibration} from 'react-native';
import uuid from 'react-native-uuid';

import AudioRecorderPlayer, {
  AudioEncoderAndroidType,
  AudioSet,
  AudioSourceAndroidType,
  AVEncoderAudioQualityIOSType,
  AVEncodingOption,
  AVModeIOSOption,
  OutputFormatAndroidType,
} from 'react-native-audio-recorder-player';

import RNFetchBlob from 'rn-fetch-blob';
import {useChatProvider} from './useMessage';
import {Message, MessageStatus, MessageType} from '../../../models/message';

interface AudioRecorderProviderProps {
  children: ReactNode;
}

interface IAudioRecorderContextData {
  prepareRecordingPath: () => Promise<void>;
  handleRecordAudio: () => Promise<void>;
  handleStopRecordAudio: () => Promise<void>;
  handleCancelRecordAudio: () => Promise<void>;
  handleResendAudio: (message: Message) => Promise<void>;
  setRecording: (value: boolean) => void;
  updateRecording: (value: boolean) => void;
  startAudioRecoder: () => Promise<void>;
  recording: boolean;
  currentTime: string;
  havePermissions: boolean;
}

export const AudioRecorderContext = createContext(
  {} as IAudioRecorderContextData,
);

const audioRecorderPlayer = new AudioRecorderPlayer();

const AudioRecorderProvider: React.FC<AudioRecorderProviderProps> = ({
  children,
}: AudioRecorderProviderProps) => {
  const {fs} = RNFetchBlob;
  const {dirs} = fs;

  const [recording, setRecording] = useState(false);
  const [havePermissions, setHavePermissions] = useState(false);
  const [stoppedRecording, setStoppedRecording] = useState(true);
  const [currentTime, setCurrentTime] = useState('');
  const [currentDecibels, setCurrentDecibels] = useState([]);
  const [duration, setDuration] = useState('');

  const [, setCurrentPath] = useState('');
  const [, setDirectory] = useState(`${dirs.CacheDir}`);

  const {
    setCurrentMessage,
    setMessages,
    setEnableActions,
    setLoadingResponse,
    handleAddTranscriptionNewMessage,
    handlePushMessage,
    // handleLoading,
    messages,
    handleStopLoading,
    threadId,
    closeHints,
  } = useChatProvider();

  // Limpando listeners
  useEffect(() => {
    return () => {
      audioRecorderPlayer.removeRecordBackListener();
      setCurrentDecibels([]);
    };
  }, []);

  const path =
    Platform.OS === 'android'
      ? `${dirs.CacheDir}/${new Date().getTime()}.amr`
      : `${new Date().getTime()}.aac`;

  const audioSet: AudioSet = useMemo(() => {
    return {
      AudioEncoderAndroid: AudioEncoderAndroidType.AMR_WB,
      OutputFormatAndroid: OutputFormatAndroidType.AMR_WB,
      AudioSourceAndroid: AudioSourceAndroidType.MIC,
      AudioSamplingRateAndroid: 16000,
      AVModeIOS: AVModeIOSOption.measurement,
      AVEncoderAudioQualityKeyIOS: AVEncoderAudioQualityIOSType.high,
      AVNumberOfChannelsKeyIOS: 1,
      AVFormatIDKeyIOS: AVEncodingOption.aac,
      AVSampleRateKeyIOS: 16000,
    };
  }, []);

  const prepareRecordingPath = useCallback(async () => {
    if (Platform.OS === 'android') {
      try {
        const grants = await PermissionsAndroid.requestMultiple([
          PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
          PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
          PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
        ]);

        if (
          grants['android.permission.WRITE_EXTERNAL_STORAGE'] ===
            PermissionsAndroid.RESULTS.GRANTED &&
          grants['android.permission.READ_EXTERNAL_STORAGE'] ===
            PermissionsAndroid.RESULTS.GRANTED &&
          grants['android.permission.RECORD_AUDIO'] ===
            PermissionsAndroid.RESULTS.GRANTED
        ) {
          const updatedDir = `${dirs.CacheDir}`;
          setHavePermissions(true);
          if (!fs.exists(updatedDir)) {
            fs.mkdir(updatedDir).then(() => {
              setDirectory(updatedDir);
            });
          } else {
            setDirectory(updatedDir);
          }
        } else {
          setHavePermissions(false);
          return;
        }
      } catch {
        console.log('ERROR');
      }
    } else {
      setHavePermissions(true);
    }
  }, [dirs.CacheDir, fs]);

  const handleRecordAudio = async () => {
    closeHints();
    if (recording) {
      return;
    }

    if (stoppedRecording && !havePermissions) {
      await prepareRecordingPath();
    }

    try {
      setRecording(true);
      await audioRecorderPlayer.startRecorder(path, audioSet, true);
      Vibration.vibrate(100);
      audioRecorderPlayer.addRecordBackListener(e => {
        let decibels = e.currentMetering;
        let duration = Math.floor(e.currentPosition);
        setCurrentDecibels(oldValue => [...oldValue, decibels]);
        setDuration(duration);
      });
    } catch (err) {
      setRecording(false);
    }
  };

  const updateAudio = (audioUri: string) => {
    const arr = audioUri.split('/');
    const testestamp = arr[arr.length - 1];
    bucket.uploadFile(audioUri, '', `${threadId}/${testestamp}`);
  };

  const getFileStatus = (audioPath: string) => {
    try {
      const newMessage: Message = {
        text: '',
        author: {
          firstName: 'John',
          id: '4c2307ba-3d40-442f-b1ff-b271f63904ca',
          lastName: 'Doe',
        },
        id: uuid.v4().toString(),
        uri: audioPath,
        type: MessageType.Audio,
        metadata: {
          decibels: currentDecibels,
          duration: +duration,
        },
      };

      // AsyncStorage.setItem(
      //   `${asyncStoragePath}:messages`,
      //   JSON.stringify([messages, newMessage]),
      // );

      handlePushMessage(newMessage);
      setCurrentMessage('');
      Keyboard.dismiss();
    } catch (err) {
      console.log('ERROR', err);
    }
  };

  const updateRecording = (value: boolean) => {
    'worklet';
    setRecording(value);
  };

  const handleStopRecordAudio = async () => {
    setStoppedRecording(true);
    setRecording(false);
    setCurrentTime('0');

    const audio = await audioRecorderPlayer.stopRecorder();
    audioRecorderPlayer.removeRecordBackListener();
    console.log('DURATION', duration);
    if (+duration < 100) {
      return;
    }
    setCurrentDecibels([]);
    const audioPath =
      Platform.OS === 'android'
        ? audio.split('file:////')[1]
        : audio.split('file:///')[1];
    setCurrentPath(audioPath);

    const messageArray = [...messages];
    const newPath = audio.split('.amr')[0];
    // await convertToMp3(audio, `${newPath}.wav`);

    const newMessage: Message = {
      text: '',
      author: {
        firstName: 'John',
        id: '4c2307ba-3d40-442f-b1ff-b271f63904ca',
        lastName: 'Doe',
      },
      id: uuid.v4().toString(),
      uri: audioPath,
      type: MessageType.Audio,
      metadata: {
        decibels: currentDecibels,
        duration: +duration,
      },
    };

    messageArray.push(newMessage);
    setMessages([...messageArray]);
    setEnableActions(false);
    try {
      setCurrentMessage('');
      Keyboard.dismiss();

      const messageId = uuid.v4().toString();
      let loadingMessage: Message = {
        text: '',
        type: MessageType.Loading,
        author: {
          id: '4c2307ba-3d40-442f-b1ff-b271f63904ca',
        },
        id: messageId,
        createdAt: new Date().getTime(),
      };

      messageArray.push(loadingMessage);
      setMessages([...messageArray]);
      console.log('MESSAGES', messages);

      const response = await RNFetchBlob.fetch(
        'POST',
        'https://api.deepgram.com/v1/listen?model=nova-2-conversationalai',
        {
          'Content-Type': 'audio/*',
          Accept: 'application/json',
          Authorization: 'Token 1133c3feea6c0a076a9e01617952c490ed157c34',
        },
        // RNFetchBlob.wrap(`${newPath}.wav`),
        RNFetchBlob.wrap(audio),
      );

      const data = await response.json();
      const result = data.results.channels[0].alternatives[0].transcript;
      // handleStopLoading();

      const newMessages = messageArray.filter(item => item.id !== messageId);
      setMessages(newMessages);

      setLoadingResponse(false);
      handleAddTranscriptionNewMessage(result);
      audioRecorderPlayer.removeRecordBackListener();
      // updateAudio(audio);
    } catch (err) {
      console.log('ERROR CONVERTER', err);
      newMessage.status = MessageStatus.Failed;
      const updatedMessages = messages.filter(
        currentMessage => currentMessage.type !== MessageType.Loading,
      );
      setMessages([...updatedMessages, newMessage]);
    } finally {
      setEnableActions(true);
      setDuration('0');
    }
  };

  const handleResendAudio = async (message: Message) => {
    const messageArray = [...messages];
    let transcriptedMessage = false;
    let transcription = '';
    setMessages([...messageArray]);
    setEnableActions(false);
    try {
      setCurrentMessage('');
      Keyboard.dismiss();

      const loadingMessageId = uuid.v4().toString();
      let loadingMessage: Message = {
        text: '',
        type: MessageType.Loading,
        author: {
          id: '4c2307ba-3d40-442f-b1ff-b271f63904ca',
        },
        id: loadingMessageId,
        createdAt: new Date().getTime(),
      };

      messageArray.push(loadingMessage);
      setMessages([...messageArray]);
      console.log('MESSAGES', messages);

      const response = await RNFetchBlob.fetch(
        'POST',
        'https://api.deepgram.com/v1/listen?model=nova-2-conversationalai',
        {
          'Content-Type': 'audio/*',
          Accept: 'application/json',
          Authorization: 'Token 1133c3feea6c0a076a9e01617952c490ed157c34',
        },
        // RNFetchBlob.wrap(`${newPath}.wav`),
        RNFetchBlob.wrap(`file:///${message.uri}`),
      );

      const data = await response.json();
      transcription = data.results.channels[0].alternatives[0].transcript;

      const newMessages = messageArray.filter(
        item => item.id !== loadingMessageId,
      );

      newMessages.map(ele => {
        if (ele.id === message.id) {
          return (ele.status = MessageStatus.Sended);
        }
      });
      setMessages(newMessages);

      setLoadingResponse(false);
      transcriptedMessage = true;
      await handleAddTranscriptionNewMessage(transcription);
    } catch (err) {
      console.log('ERROR CONVERTER', err);

      if (!transcriptedMessage) {
        message.status = MessageStatus.Failed;
        const updatedMessages = messages.filter(
          currentMessage => currentMessage.type !== MessageType.Loading,
        );
        setMessages([...updatedMessages]);
      }
    } finally {
      setEnableActions(true);
      setDuration('0');
    }
  };

  const handleTranscription = async (newPath: string) => {
    const messageId = uuid.v4().toString();
    let loadingMessage: Message = {
      text: '',
      type: MessageType.Loading,
      author: {
        id: '4c2307ba-3d40-442f-b1ff-b271f63904ca',
      },
      id: messageId,
      createdAt: new Date().getTime(),
      enableTranslate: false,
    };

    setMessages(oldMessages => [...oldMessages, loadingMessage]);

    const response = await RNFetchBlob.fetch(
      'POST',
      'https://api.deepgram.com/v1/listen',
      {
        'Content-Type': 'audio/*',
        Accept: 'application/json',
        Authorization: 'Token 1133c3feea6c0a076a9e01617952c490ed157c34',
      },
      RNFetchBlob.wrap(newPath),
    );

    const data = await response.json();
    const result = data.results.channels[0].alternatives[0].transcript;
    // handleStopLoading();
    const newMessages = messages.filter(item => item.id !== messageId);
    setMessages(newMessages);

    setLoadingResponse(false);
    handleAddTranscriptionNewMessage(result);
  };

  const handleCancelRecordAudio = async () => {
    setStoppedRecording(true);
    setRecording(false);
    setCurrentTime('0');

    const audio = await audioRecorderPlayer.stopRecorder();
    audioRecorderPlayer.removeRecordBackListener();
    const audioPath =
      Platform.OS === 'android' ? audio.split('file:////')[1] : audio;
    RNFetchBlob.fs.unlink(audioPath);
  };

  const startAudioRecoder = async () => {
    await prepareRecordingPath();
  };

  const convertToMp3 = async (originalPath: string, outputPath: string) => {
    try {
      console.log('Conversão para MP3 concluída');
    } catch (error) {
      console.error('Erro na conversão para MP3', error);
    }
  };

  return (
    <AudioRecorderContext.Provider
      value={{
        updateRecording,
        prepareRecordingPath,
        handleRecordAudio,
        handleStopRecordAudio,
        handleCancelRecordAudio,
        handleResendAudio,
        setRecording,
        startAudioRecoder,
        recording,
        currentTime,
        havePermissions,
      }}>
      {children}
    </AudioRecorderContext.Provider>
  );
};

function useAudioRecorder(): IAudioRecorderContextData {
  const context = useContext(AudioRecorderContext);
  return context;
}

export {AudioRecorderProvider, useAudioRecorder};
