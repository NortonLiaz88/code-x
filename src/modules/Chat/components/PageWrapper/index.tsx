import * as React from 'react';
import * as Animatable from 'react-native-animatable';
import {KeyboardAwareFlatList} from 'react-native-keyboard-aware-scroll-view';
import {widthPercentageToDP as wp} from 'react-native-responsive-screen';
import uuid from 'react-native-uuid';
import {
  ChatWrapper,
  HeaderTitle,
  HeaderWrapper,
  SizedBox,
  SubjectListWrapper,
} from './styles';

import {useNavigation} from '@react-navigation/native';
import {View} from 'react-native';
import {IconButton} from 'react-native-paper';
import {
  subjects,
  subjectIcons,
  subjectColors,
} from '../../../../assets/constants';
import {RolePlay} from '../../../../enums/role-play-enum';
import {useChatProvider} from '../../hooks/useMessage';
import {ActionBar} from '../ActionBar';
import {BlurModal} from '../FinishConversation';
import {Hints} from '../Hints';
import {InputMessage} from '../InputMessage';
import {MessageHandler} from '../MessageHandler';
import {RolePlayCompoment} from '../RolePlay';
import {Subject} from '../Subjects';
import DefaultButton from '../../../../components/DefaultButton';

export const subjectDelay = [100, 150, 250, 300, 350];

export const ChatScreenWrapper: React.FC = () => {
  const {
    enableFinishButton,
    enableActions,
    messages,
    hints,
    currentMessage,
    showInputBar,
    showHints,
    showSubjects,
    showFinishModal,
    startConversation,
    rolePlay,
    closeHints,
    handleSubject,
    handleHints,
    handleHideInputBar,
    handleAddHint,
    handleAddNewMessage,
    handleLoadMessages,
    handleShowInputBar,
    setCurrentMessage,
    flushChat,
    handleFinish,
    loadingResponse,
    loadingHints,
  } = useChatProvider();

  const {goBack} = useNavigation();

  const flatList = React.useRef(null);

  // eslint-disable-next-line react/no-unstable-nested-components
  const RolePlayRender = () => {
    if (rolePlay === RolePlay.STARTED || rolePlay === RolePlay.ENDED) {
      return <RolePlayCompoment status={rolePlay} />;
    } else {
      return null;
    }
  };

  React.useEffect(() => {
    const initChat = async () => {
      handleLoadMessages();
    };
    initChat();
    return () => {
      flushChat();
    };
  }, []);

  return (
    <ChatWrapper>
      <HeaderWrapper>
        <IconButton onPress={() => goBack()} name="chevron-left" />
        <HeaderTitle>Octavia</HeaderTitle>
        <SizedBox />
      </HeaderWrapper>
      <KeyboardAwareFlatList
        enableAutomaticScroll
        style={{flexBasis: 2, flexGrow: 2}}
        ref={flatList}
        contentContainerStyle={{paddingBottom: 16}}
        onContentSizeChange={() =>
          flatList?.current?.scrollToEnd({animated: true})
        }
        data={messages}
        renderItem={message => (
          <MessageHandler
            item={message.item}
            key={message?.item.id}
            currentUser={'4c2307ba-3d40-442f-b1ff-b271f63904ca'}
          />
        )}
        keyExtractor={message => message.id}
      />

      {showSubjects && (
        <SubjectListWrapper>
          {subjects.map((subject, index) => (
            <Animatable.View
              key={uuid.v4().toString()}
              animation="fadeInUp"
              duration={250}
              delay={subjectDelay[index]}
              style={{display: 'flex', flexWrap: 'wrap', width: wp(45)}}>
              <Subject
                icon={subjectIcons[index]}
                color={subjectColors[index]}
                onPress={() => handleSubject(subject.value)}
                key={index}
                title={subject.title}
                subtitle={subject.subtitle}
                type={'SHORT'}
                value={subject.value}
                textColor={index > 3 ? '#D9D9D9' : undefined}
              />
            </Animatable.View>
          ))}
        </SubjectListWrapper>
      )}

      <View
        style={{
          justifyContent: 'flex-end',
          marginTop: 8,
        }}>
        <View>
          {showHints && <Hints handleHint={handleAddHint} hints={hints} />}

          <>
            {!enableFinishButton ? (
              <>
                {showInputBar ? (
                  <InputMessage
                    currentMessage={currentMessage}
                    handleFocus={() =>
                      flatList?.current?.scrollToEnd({animated: true})
                    }
                    handleCancel={() => handleHideInputBar()}
                    handleAddNewMessage={() => handleAddNewMessage()}
                    handleMessageChange={value => setCurrentMessage(value)}
                  />
                ) : (
                  <ActionBar
                    disabled={!enableActions ?? showSubjects}
                    loading={loadingHints}
                    opennedHints={showHints}
                    handleShowInputBar={() => handleShowInputBar()}
                    handleShowHints={() => handleHints()}
                    handleCloseHints={() => closeHints()}
                  />
                )}
              </>
            ) : (
              <>
                {enableFinishButton && (
                  <DefaultButton
                    onPress={handleFinish}
                    title={'FINISH'}
                    type={'PRIMARY'}
                  />
                )}
              </>
            )}
          </>
        </View>
      </View>

      <BlurModal visible={showFinishModal} />
    </ChatWrapper>
  );
};
