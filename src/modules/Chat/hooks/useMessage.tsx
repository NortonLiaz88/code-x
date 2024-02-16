import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import Sound from 'react-native-sound';
import {AppState, Keyboard} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import uuid from 'react-native-uuid';
// import RNFetchBlob from 'rn-fetch-blob';

import {
  asyncStoragePath,
  messages as staticMessages,
  subjectBubble,
  subjects,
} from '../../../assets/constants';
import {
  Message,
  MessageType,
  CustomMessage,
  MessageStatus,
} from '../../../models/message';

import {api} from '../../../services/api';
import {useAuthProvider} from '../../Auth/hooks/use-auth';
import {RolePlay} from '../../../enum/role-play-enum';

Sound.setCategory('AudioProcessing', true);

interface ChatProviderProps {
  children: ReactNode;
}

interface ChatContextData {
  startConversation: boolean;
  messages: Message[];
  hints: Message[];
  showInputBar: boolean;
  showHints: boolean;
  showSubjects: boolean;
  loadingResponse: boolean;
  loadingHints: boolean;
  currentMessage: string;
  rolePlay: RolePlay;
  enableActions: boolean;
  enableFinishButton: boolean;
  showFinishModal: boolean;
  threadId: string;
  handleAddHint: (value: string) => Promise<void>;
  setMessages: (value: React.SetStateAction<Message[]>) => void;
  setCurrentMessage: (value: string) => void;
  setSubject: (value: string) => void;
  setLoadingResponse: (value: boolean) => void;
  handleLoadMessages(): void;
  handleAddNewMessage(): void;
  handleAddTranscriptionNewMessage: (text: string) => Promise<void>;
  handleShowInputBar(): void;
  handleHideInputBar(): void;
  handleHints(): void;
  // handleLoading: (isAuthor?: boolean) => void;
  handleFinish: () => void;
  handlePushMessage: (message: Message) => void;
  handleStopLoading: () => void;
  closeHints: () => void;
  handleSubject: (newSubject: string) => Promise<void>;
  resendSubject: (pendingMessage: Message) => Promise<void>;
  flushChat: () => void;
  setEnableActions: (value: boolean) => void;
  resendMessage: (pendingMessage: Message) => Promise<void>;
}

export const ChatContext = createContext({} as ChatContextData);

const ChatProvider: React.FC<ChatProviderProps> = ({
  children,
}: ChatProviderProps) => {
  const [threadId, setThreadId] = React.useState('');
  const [messages, setMessages] = React.useState<Message[]>([]);
  const [currentMessage, setCurrentMessage] = React.useState('');
  const [showInputBar, setShowInputBar] = React.useState(false);
  const [showHints, setShowHints] = React.useState(false);
  const [showSubjects, setShowSubjects] = React.useState(false);
  const [loadingResponse, setLoadingResponse] = React.useState(false);
  const [loadingHints, setLoadingHints] = React.useState(false);
  const [enableFinishButton, setEnableFinishButton] = React.useState(false);
  const [showFinishModal, setShowFinishModal] = React.useState(false);

  const [enableActions, setEnableActions] = React.useState(false);
  const [startConversation, setStartConversation] = React.useState(false);
  const [rolePlay, setRolePlay] = React.useState<RolePlay>(
    RolePlay.DEACTIVATED,
  );
  const [startConversationMessage, setStartConversationMessage] =
    React.useState('');
  const [lastInteraction, setLastInteraction] = React.useState([]);
  const [subject, setSubject] = React.useState('');
  const [hints, setHints] = React.useState<Message[]>([]);

  const [appState, setAppState] = useState(AppState.currentState);

  const soundRef = useRef<Sound>();
  const {token} = useAuthProvider();

  useEffect(() => {
    const appStateListener = AppState.addEventListener(
      'change',
      nextAppState => {
        if (
          appState.match(/inactive|background/) &&
          nextAppState === 'active'
        ) {
          soundRef?.current?.play(() => {
            soundRef?.current?.release(); // Libera os recursos após a reprodução
            setEnableActions(true);
          });
          if (showSubjects) {
            setEnableActions(false);
          }
        } else if (nextAppState.match(/inactive|background/)) {
          soundRef?.current && soundRef?.current.pause();
        }
        setAppState(nextAppState);
      },
    );
    return () => {
      appStateListener.remove();
    };
  });

  const handleSubject = async (newSubject: string) => {
    let currentSubject = newSubject;

    if (newSubject.toString().toLocaleLowerCase() === 'surprise') {
      currentSubject =
        subjects[Math.floor(Math.random() * subjects.length)].value;
    }
    const subjectKey = newSubject.toString().toLocaleLowerCase();
    const newMessage: CustomMessage = {
      text: subjectBubble.user[subjectKey].customText,
      author: {
        firstName: 'John',
        id: '4c2307ba-3d40-442f-b1ff-b271f63904ca',
        lastName: 'Doe',
      },
      id: uuid.v4().toString(),
      type: MessageType.CustomText,
      backgroundColor: subjectBubble.user[subjectKey].background,
      textColor: subjectBubble.user[subjectKey].textColor,
      customText: subjectBubble.user[subjectKey].customText,
      status: MessageStatus.Pending,
      enableTranslate: false,
    };

    try {
      setMessages(oldMessages => [...oldMessages, newMessage]);
      setShowSubjects(false);
      setLoadingResponse(true);

      const messageId = uuid.v4().toString();

      let loadingMessage: Message = {
        text: '',
        type: MessageType.Loading,
        author: {
          id: '4c2307ba-3d40-442f-b1ff-loading',
        },
        id: messageId,
        createdAt: new Date().getTime(),
        enableTranslate: false,
      };

      setMessages(oldMessages => [...oldMessages, loadingMessage]);

      const {data} = await api.post('chatbot/bot_reply', {
        subject: currentSubject,
        message: startConversationMessage,
        thread_id: threadId,
      });

      setLastInteraction(data?.messages);
      setStartConversation(true);
      setSubject(currentSubject);

      const updatedMessages = messages.filter(
        currentMessage => currentMessage.type !== MessageType.Loading,
      );

      setMessages([...updatedMessages, newMessage]);

      for await (const message of data?.messages) {
        const newMessage: Message = {
          text: message.text,
          type: MessageType.Text,
          author: {
            id: '4c2307ba-3d40-442f-b1ff-b271f639011ca',
          },
          id: message.id,
          createdAt: new Date().getTime(),
        };

        await AsyncStorage.setItem(`${asyncStoragePath}:subject`, newSubject);
        setMessages(oldMessages => [...oldMessages, newMessage]);
        setEnableActions(true);
      }
    } catch (err) {
      console.log('SUBJECT MESSAGE ERROR', err);
      newMessage.status = MessageStatus.Failed;
      const updatedMessages = messages.filter(
        currentMessage => currentMessage.type !== MessageType.Loading,
      );
      setMessages([...updatedMessages, newMessage]);
    } finally {
      setLoadingResponse(false);
    }
  };

  const handleHints = async () => {
    try {
      setLoadingHints(true);
      setEnableActions(false);
      const {data} = await api.post('chatbot/helper', {thread_id: threadId});
      setHints(data?.messages);
      setShowHints(true);
    } catch (err) {
      console.log(err);
    } finally {
      setLoadingHints(false);
      setEnableActions(true);
    }
  };

  const closeHints = () => {
    setHints([]);
    setShowHints(false);
  };

  async function handleLoadMessages() {
    // const storedMessages = await AsyncStorage.getItem(
    //   `${asyncStoragePath}:messages`,
    // );

    // if (storedMessages === null) {
    // api
    //   .post('chatbot/bot_reply', {
    //     event: 'BOT_START',
    //     message: '',
    //   })
    //   .then(async res => {
    //     setStartConversationMessage(res.data.message);
    //     setThreadId(res.data.thread_id);
    //     await AsyncStorage.setItem(
    //       `${asyncStoragePath}:threadId`,
    //       res.data.thread_id,
    //     );
    //   })
    //   .catch(err => {
    //     console.log('TOKEN', token);
    //     console.log('ERROR AT START', err);
    //   });

    for await (const message of staticMessages) {
      const newMessage: Message = {
        text: message.text,
        type: message.type as MessageType,
        author: {
          id: message?.author?.id,
        },
        id: message.id,
        createdAt: new Date().getTime(),
        enableTranslate: false,
      };

      setMessages(oldMessages => [...oldMessages, newMessage]);
      console.log('New message', newMessage);

    }
    setShowSubjects(true);
    // } else {
    //   const jsonStoredMessages: Message[] = JSON.parse(storedMessages!);
    //   const storedThreadId = await AsyncStorage.getItem(
    //     `${asyncStoragePath}:threadId`,
    //   );
    //   setStartConversation(true);
    //   setEnableActions(true);
    //   setThreadId(storedThreadId!);
    //   for await (const message of jsonStoredMessages) {
    //     const newMessage: Message = {
    //       text: message.text,
    //       type: message.type as MessageType,
    //       author: {
    //         id: message?.author?.id,
    //       },
    //       id: message.id,
    //       createdAt: new Date().getTime(),
    //     };

    //     setMessages(oldMessages => [...oldMessages, newMessage]);
    //   }
    // }
  }

  const handleAddNewMessage = useCallback(async () => {
    const id = uuid.v4().toString();
    setCurrentMessage('');
    handleHideInputBar();

    const newMessage: Message = {
      text: currentMessage,
      author: {
        firstName: 'John',
        id: '4c2307ba-3d40-442f-b1ff-b271f63904ca',
        lastName: 'Doe',
      },
      id: id,
      type: MessageType.Text,
      status: MessageStatus.Pending,
    };

    setMessages(oldMessages => [...oldMessages, newMessage]);

    try {
      setLoadingResponse(true);

      let loadingMessage: Message = {
        text: '',
        type: MessageType.Loading,
        author: {
          id: '4c2307ba-3d40-442f-b1ff-loading',
        },
        id: uuid.v4().toString(),
        createdAt: new Date().getTime(),
        enableTranslate: false,
      };

      setMessages(oldMessages => [...oldMessages, loadingMessage]);

      const {data} = await api.post('chatbot/bot_reply', {
        message: currentMessage,
        subject: subject,
        thread_id: threadId,
      });

      console.log('NEW MESSAGE ==>', newMessage);

      newMessage.status = MessageStatus.Sended;

      const updatedMessages = messages.filter(
        currentMessage => currentMessage.type !== MessageType.Loading,
      );

      setMessages([...updatedMessages, newMessage]);

      if (data.is_start && rolePlay !== RolePlay.STARTED) {
        setRolePlay(RolePlay.STARTED);
        const subjectKey = subject.toString().toLocaleLowerCase();

        const newMessage: CustomMessage = {
          author: {
            firstName: 'John',
            id: '4c2307ba-3d40-442f-b1ff-b271f63904c1asda',
            lastName: 'Doe',
          },
          id: uuid.v4().toString(),
          type: MessageType.CustomText,
          ...subjectBubble.bot[subjectKey],
          text: subjectBubble.bot[subjectKey].textStart,
          customText: subjectBubble.bot[subjectKey].customText,
        };
        setMessages(oldMessages => [...oldMessages, newMessage]);
      } else if (data.is_start && rolePlay === RolePlay.STARTED) {
        setRolePlay(RolePlay.STARTED);
      } else if (data.is_end) {
        setRolePlay(RolePlay.ENDED);
        const subjectKey = subject.toString().toLocaleLowerCase();
        const newMessage: CustomMessage = {
          author: {
            firstName: 'John',
            id: '4c2307ba-3d40-442f-b1ff-b271f63904c1asda',
            lastName: 'Doe',
          },
          id: uuid.v4().toString(),
          type: MessageType.CustomText,
          ...subjectBubble.bot[subjectKey],
          text: subjectBubble.bot[subjectKey].textEnd,
        };
        setMessages(oldMessages => [...oldMessages, newMessage]);
      } else {
        setRolePlay(RolePlay.DEACTIVATED);
      }

      for await (const message of data?.messages) {
        const botMessage: Message = {
          text: message.text,
          type: MessageType.Text,
          author: {
            id: '4c2307ba-3d40-442f-b1ff-b271f639011ca',
          },
          id: message.id,
          createdAt: new Date().getTime(),
          enableTranslate: false,
        };

        await AsyncStorage.setItem(
          `${asyncStoragePath}:messages`,
          JSON.stringify([...messages, botMessage]),
        );
        setMessages(oldMessages => [...oldMessages, botMessage]);
        setEnableActions(false);

        setEnableActions(true);
      }
      if (data.is_end) {
        console.log('END ROLE PLAY');
        setEnableActions(false);
        setShowInputBar(false);
        setEnableFinishButton(true);
      }
    } catch (err) {
      console.log('Error at add new message ==>', err);
      const updatedMessages = messages.filter(
        currentMessage => currentMessage.type !== MessageType.Loading,
      );
      newMessage.status = MessageStatus.Failed;
      setMessages([...updatedMessages, newMessage]);
    } finally {
      setLoadingResponse(false);
    }
  }, [currentMessage, subject, threadId, rolePlay, messages]);

  const handleAddTranscriptionNewMessage = async (text: string) => {
    setCurrentMessage('');
    handleHideInputBar();
    setEnableActions(false);
    const messageId = uuid.v4();
    const messageArray = [...messages];

    // handleStopLoading();

    const newMessage: Message = {
      text: text,
      author: {
        firstName: 'John',
        id: '4c2307ba-3d40-442f-b1ff-b271f63904ca',
        lastName: 'Doe',
      },
      id: uuid.v4().toString(),
      type: MessageType.Text,
      status: MessageStatus.Pending,
    };

    messageArray.push(newMessage);
    setMessages([...messageArray]);

    try {
      // handleLoading();
      setLoadingResponse(true);

      let loadingMessage: Message = {
        text: '',
        type: MessageType.Loading,
        author: {
          id: '4c2307ba-3d40-442f-b1ff-loading',
        },
        id: uuid.v4().toString(),
        createdAt: new Date().getTime(),
      };

      messageArray.push(loadingMessage);
      setMessages([...messageArray]);

      const {data} = await api.post('chatbot/bot_reply', {
        message: text,
        subject: subject,
        thread_id: threadId,
      });

      newMessage.status = MessageStatus.Sended;

      const newMessages = messageArray.filter(item => item.id !== messageId);
      setMessages(newMessages);

      handleRolePlays(data);
      await handleBotResponse(data?.messages);
    } catch (err) {
      console.log('ERROR CONVERTER', err);
      console.log('LOG MESSAGE', newMessage);
      newMessage.status = MessageStatus.Failed;
      const updatedMessages = messages.filter(
        currentMessage => currentMessage.type !== MessageType.Loading,
      );
      setMessages([...updatedMessages, newMessage]);
      // handleStopLoading();
    } finally {
      setEnableActions(true);
    }
  };

  const handleAddHint = useCallback(async (value: string) => {
    setCurrentMessage(value);
    setShowHints(false);
    setShowInputBar(true);
  }, []);

  const handleStopLoading = useCallback(() => {
    const newMessages = messages.filter(
      item => item.type !== MessageType.Loading,
    );
    setMessages(newMessages);
  }, [messages]);

  const handlePushMessage = useCallback((message: Message) => {
    setMessages(oldMessages => [...oldMessages, message]);
  }, []);

  const handleRolePlays = useCallback(
    (data: any) => {
      if (data.is_start && rolePlay !== RolePlay.STARTED) {
        setRolePlay(RolePlay.STARTED);
        const subjectKey = subject.toString().toLocaleLowerCase();

        const roleplayMessageStart: CustomMessage = {
          author: {
            firstName: 'John',
            id: '4c2307ba-3d40-442f-b1ff-b271f63904c1asda',
            lastName: 'Doe',
          },
          id: uuid.v4().toString(),
          type: MessageType.CustomText,
          ...subjectBubble.bot[subjectKey],
          text: subjectBubble.bot[subjectKey].textStart,
          customText: subjectBubble.bot[subjectKey].customText,
        };
        handlePushMessage(roleplayMessageStart);
      } else if (data.is_start && rolePlay === RolePlay.STARTED) {
        setRolePlay(RolePlay.STARTED);
      } else if (data.is_end) {
        const subjectKey = subject.toString().toLocaleLowerCase();

        setRolePlay(RolePlay.ENDED);
        const roleplayMessageEnd: CustomMessage = {
          author: {
            firstName: 'John',
            id: '4c2307ba-3d40-442f-b1ff-b271f63904c1asda',
            lastName: 'Doe',
          },
          id: uuid.v4().toString(),
          type: MessageType.CustomText,
          ...subjectBubble.bot[subjectKey],
          text: subjectBubble.bot[subjectKey].textEnd,
        };
        handlePushMessage(roleplayMessageEnd);
        setEnableActions(false);
      } else {
        setRolePlay(RolePlay.DEACTIVATED);
      }
    },
    [rolePlay, subject],
  );

  const handleFinish = () => {
    setShowFinishModal(true);
  };

  const handleBotResponse = async (botResponse: Message[]) => {
    for await (const message of botResponse) {
      const botMessage: Message = {
        text: message.text,
        type: MessageType.Text,
        author: {
          id: '4c2307ba-3d40-442f-b1ff-b271f639011ca',
        },
        id: uuid.v4().toString(),
        createdAt: new Date().getTime(),
      };

      // await AsyncStorage.setItem(
      //   `${asyncStoragePath}:messages`,
      //   JSON.stringify([...messages, botMessage]),
      // );
      handlePushMessage(botMessage);
      setHints([]);
      setShowHints(false);
      setEnableActions(false);
      if (message.audio_uri) {
        await fetchSpeechServer(message.audio_uri);
      } else {
        await fetchSpeech(message.text, 'nova', true);
      }
    }
  };

  const resendSubject = async (pendingMessage: Message) => {
    try {
      console.log('RESEND SUBJECT', pendingMessage);
      let loadingMessage: Message = {
        text: '',
        type: MessageType.Loading,
        author: {
          id: '4c2307ba-3d40-442f-b1ff-loading',
        },
        id: uuid.v4().toString(),
        createdAt: new Date().getTime(),
      };

      console.log('INIT ==>', pendingMessage);

      setMessages(oldMessages => [...oldMessages, loadingMessage]);
      console.log(
        'RESEND MESSAGE',
        pendingMessage.text.toLowerCase(),
        threadId,
      );

      const {data} = await api.post('chatbot/bot_reply', {
        subject: pendingMessage.text.toUpperCase(),
        message: '',
        thread_id: threadId,
      });

      const filteredMessages = messages.filter(
        currentMessage => currentMessage.type !== MessageType.Loading,
      );

      setMessages([...filteredMessages]);
      console.log('PENDING MESSAGE ==>', pendingMessage);

      pendingMessage.status = MessageStatus.Sended;

      const updatedMessages = messages.map(item => {
        if (item.id === pendingMessage.id) {
          return {...item, status: MessageStatus.Sended};
        }
        return item;
      });

      setMessages(updatedMessages);

      if (data.is_start && rolePlay !== RolePlay.STARTED) {
        setRolePlay(RolePlay.STARTED);
        const subjectKey = subject.toString().toLocaleLowerCase();

        const newMessage: CustomMessage = {
          author: {
            firstName: 'John',
            id: '4c2307ba-3d40-442f-b1ff-b271f63904c1asda',
            lastName: 'Doe',
          },
          id: uuid.v4().toString(),
          type: MessageType.CustomText,
          ...subjectBubble.bot[subjectKey],
          text: subjectBubble.bot[subjectKey].textStart,
          customText: subjectBubble.bot[subjectKey].customText,
        };
        setMessages(oldMessages => [...oldMessages, newMessage]);
      } else if (data.is_start && rolePlay === RolePlay.STARTED) {
        setRolePlay(RolePlay.STARTED);
      } else if (data.is_end) {
        setRolePlay(RolePlay.ENDED);
        const subjectKey = subject.toString().toLocaleLowerCase();
        const newMessage: CustomMessage = {
          author: {
            firstName: 'John',
            id: '4c2307ba-3d40-442f-b1ff-b271f63904c1asda',
            lastName: 'Doe',
          },
          id: uuid.v4().toString(),
          type: MessageType.CustomText,
          ...subjectBubble.bot[subjectKey],
          text: subjectBubble.bot[subjectKey].textEnd,
        };
        setMessages(oldMessages => [...oldMessages, newMessage]);
      } else {
        setRolePlay(RolePlay.DEACTIVATED);
      }

      for await (const message of data?.messages) {
        const botMessage: Message = {
          text: message.text,
          type: MessageType.Text,
          author: {
            id: '4c2307ba-3d40-442f-b1ff-b271f639011ca',
          },
          id: message.id,
          createdAt: new Date().getTime(),
          enableTranslate: false,
        };

        await AsyncStorage.setItem(
          `${asyncStoragePath}:messages`,
          JSON.stringify([...messages, botMessage]),
        );
        setMessages(oldMessages => [...oldMessages, botMessage]);
        setEnableActions(false);

        setEnableActions(true);
      }
      if (data.is_end) {
        console.log('END ROLE PLAY');
        setEnableActions(false);
        setShowInputBar(false);
        setEnableFinishButton(true);
      }
    } catch (err) {
      console.log('Err', err);
      console.log(err);
      const updatedMessages = messages.filter(
        currentMessage => currentMessage.type !== MessageType.Loading,
      );
      setMessages([...updatedMessages]);
    }
  };

  const resendMessage = async (pendingMessage: Message) => {
    try {
      let loadingMessage: Message = {
        text: '',
        type: MessageType.Loading,
        author: {
          id: '4c2307ba-3d40-442f-b1ff-loading',
        },
        id: uuid.v4().toString(),
        createdAt: new Date().getTime(),
      };

      console.log('INIT ==>', pendingMessage);

      setMessages(oldMessages => [...oldMessages, loadingMessage]);

      const {data} = await api.post('chatbot/bot_reply', {
        message: pendingMessage.text,
        subject: subject,
        thread_id: threadId,
      });

      const filteredMessages = messages.filter(
        currentMessage => currentMessage.type !== MessageType.Loading,
      );

      setMessages([...filteredMessages]);
      console.log('PENDING MESSAGE ==>', pendingMessage);

      pendingMessage.status = MessageStatus.Sended;

      const updatedMessages = messages.map(item => {
        if (item.id === pendingMessage.id) {
          return {...item, status: MessageStatus.Sended};
        }
        return item;
      });

      setMessages(updatedMessages);

      if (data.is_start && rolePlay !== RolePlay.STARTED) {
        setRolePlay(RolePlay.STARTED);
        const subjectKey = subject.toString().toLocaleLowerCase();

        const newMessage: CustomMessage = {
          author: {
            firstName: 'John',
            id: '4c2307ba-3d40-442f-b1ff-b271f63904c1asda',
            lastName: 'Doe',
          },
          id: uuid.v4().toString(),
          type: MessageType.CustomText,
          ...subjectBubble.bot[subjectKey],
          text: subjectBubble.bot[subjectKey].textStart,
          customText: subjectBubble.bot[subjectKey].customText,
        };
        setMessages(oldMessages => [...oldMessages, newMessage]);
      } else if (data.is_start && rolePlay === RolePlay.STARTED) {
        setRolePlay(RolePlay.STARTED);
      } else if (data.is_end) {
        setRolePlay(RolePlay.ENDED);
        const subjectKey = subject.toString().toLocaleLowerCase();
        const newMessage: CustomMessage = {
          author: {
            firstName: 'John',
            id: '4c2307ba-3d40-442f-b1ff-b271f63904c1asda',
            lastName: 'Doe',
          },
          id: uuid.v4().toString(),
          type: MessageType.CustomText,
          ...subjectBubble.bot[subjectKey],
          text: subjectBubble.bot[subjectKey].textEnd,
        };
        setMessages(oldMessages => [...oldMessages, newMessage]);
      } else {
        setRolePlay(RolePlay.DEACTIVATED);
      }

      for await (const message of data?.messages) {
        const botMessage: Message = {
          text: message.text,
          type: MessageType.Text,
          author: {
            id: '4c2307ba-3d40-442f-b1ff-b271f639011ca',
          },
          id: message.id,
          createdAt: new Date().getTime(),
          enableTranslate: false,
        };

        await AsyncStorage.setItem(
          `${asyncStoragePath}:messages`,
          JSON.stringify([...messages, botMessage]),
        );
        setMessages(oldMessages => [...oldMessages, botMessage]);
        setEnableActions(false);

        setEnableActions(true);
      }
      if (data.is_end) {
        console.log('END ROLE PLAY');
        setEnableActions(false);
        setShowInputBar(false);
        setEnableFinishButton(true);
      }
    } catch (err) {
      console.log('Err', err);
      console.log(err);
      const updatedMessages = messages.filter(
        currentMessage => currentMessage.type !== MessageType.Loading,
      );
      setMessages([...updatedMessages]);
    }
  };

  const flushChat = async () => {
    await AsyncStorage.clear();
    setCurrentMessage('');
    setMessages([]);
    setRolePlay(RolePlay.DEACTIVATED);
    setEnableActions(false);
    setShowHints(false);
    setShowSubjects(false);
    setShowInputBar(false);
    setSubject('');
    soundRef.current?.release();
  };

  function handleShowInputBar() {
    closeHints();
    setShowInputBar(true);
  }

  function handleHideInputBar() {
    Keyboard.dismiss();
    setShowInputBar(false);
    setCurrentMessage('');
  }

  return (
    <ChatContext.Provider
      value={{
        closeHints,
        handleHints,
        handleAddHint,
        handleSubject,
        handleLoadMessages,
        handleHideInputBar,
        handleAddNewMessage,
        handleAddTranscriptionNewMessage,
        handlePushMessage,
        handleFinish,
        resendMessage,
        resendSubject,
        // handleLoading,
        handleStopLoading,
        handleShowInputBar,
        setMessages,
        setCurrentMessage,
        setSubject,
        setEnableActions,
        flushChat,
        setLoadingResponse,
        loadingResponse,
        loadingHints,
        hints,
        enableFinishButton,
        enableActions,
        showInputBar,
        showHints,
        showFinishModal,
        showSubjects,
        currentMessage,
        messages,
        startConversation,
        rolePlay,
        threadId,
      }}>
      {children}
    </ChatContext.Provider>
  );
};

function useChatProvider(): ChatContextData {
  const context = useContext(ChatContext);
  return context;
}

export {ChatProvider, useChatProvider};
