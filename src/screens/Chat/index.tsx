/* eslint-disable react-native/no-inline-styles */
import React from 'react';
import {AvatarWrapper, ChatWrapper, HeaderTitle, HeaderWrapper} from './styles';
import {Image, View} from 'react-native';
import {KeyboardAwareFlatList} from 'react-native-keyboard-aware-scroll-view';

import DefaultButton from '../../components/DefaultButton';
import {useChatProvider} from '../../modules/Chat/hooks/useMessage';
import {MessageHandler} from '../../modules/Chat/components/MessageHandler';
import {InputMessage} from '../../modules/Chat/components/InputMessage';

export default function Chat() {
  const {
    enableFinishButton,
    enableActions,
    messages,
    currentMessage,
    showInputBar,
    showHints,
    showSubjects,
    closeHints,
    handleHints,
    handleHideInputBar,
    handleAddNewMessage,
    handleLoadMessages,
    handleShowInputBar,
    setCurrentMessage,
    flushChat,
    handleFinish,
    loadingHints,
  } = useChatProvider();

  React.useEffect(() => {
    const initChat = async () => {
      handleLoadMessages();
    };
    initChat();
    return () => {
      flushChat();
    };
  }, []);

  const flatList = React.useRef(null);

  return (
    <ChatWrapper>
      <HeaderWrapper>
        <AvatarWrapper>
          <Image
            style={{
              flex: 1,
              resizeMode: 'center',
              borderRadius: 32,
            }}
            source={require('../../assets/images/chat/avatar.png')}
          />
        </AvatarWrapper>
        <HeaderTitle>online</HeaderTitle>
      </HeaderWrapper>
      <KeyboardAwareFlatList
        enableAutomaticScroll
        style={{flexBasis: 2, flexGrow: 2}}
        ref={flatList}
        contentContainerStyle={{paddingVertical: 16}}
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

      <View
        style={{
          justifyContent: 'flex-end',
          marginTop: 8,
        }}>
        <View>
          <>
            {!enableFinishButton ? (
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
    </ChatWrapper>
  );
}
