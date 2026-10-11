/* eslint-disable react-native/no-inline-styles */
import React from 'react';
import {Image, TouchableOpacity, View} from 'react-native';
import {KeyboardAwareFlatList} from 'react-native-keyboard-aware-scroll-view';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {Clock, MessageAdd} from 'iconsax-react-native';

import {useChatProvider} from '../../modules/Chat/hooks/useMessage';
import {MessageHandler} from '../../modules/Chat/components/MessageHandler';
import {InputMessage} from '../../modules/Chat/components/InputMessage';
import {QuickReplies} from '../../modules/Chat/components/QuickReplies';
import LoadingBotResponse from '../../modules/Chat/components/LoadinBotResponse';
import {ChatStackParamList} from '../../routes/chat.stack.routes';
import {
  AvatarWrapper,
  ChatWrapper,
  HeaderActions,
  HeaderTitle,
  HeaderWrapper,
  OfflineNotice,
} from './styles';

export default function Chat() {
  const navigation =
    useNavigation<NativeStackNavigationProp<ChatStackParamList>>();
  const {
    topic,
    messages,
    quickReplies,
    currentMessage,
    online,
    loadingResponse,
    waitingForTutor,
    setCurrentMessage,
    sendMessage,
    startNewConversation,
  } = useChatProvider();

  const flatList = React.useRef<any>(null);
  // Jump to the newest message without an animated scroll.
  const scrollToEnd = () => flatList?.current?.scrollToEnd({animated: false});

  return (
    <ChatWrapper>
      <HeaderWrapper>
        <AvatarWrapper>
          <Image
            style={{flex: 1, resizeMode: 'center', borderRadius: 32}}
            source={require('../../assets/images/chat/avatar.png')}
          />
        </AvatarWrapper>
        <HeaderTitle numberOfLines={1}>{topic || 'Tutor'}</HeaderTitle>
        <HeaderActions>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Conversas anteriores"
            onPress={() => navigation.navigate('ChatHistory')}>
            <Clock color="#fff" size={28} />
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Nova conversa"
            disabled={loadingResponse}
            onPress={startNewConversation}>
            <MessageAdd color="#fff" size={28} />
          </TouchableOpacity>
        </HeaderActions>
      </HeaderWrapper>

      {!online && (
        <OfflineNotice accessibilityLiveRegion="polite">
          Sem conexão. Pode continuar perguntando: as perguntas são enviadas
          quando a conexão voltar.
        </OfflineNotice>
      )}

      <KeyboardAwareFlatList
        style={{flexBasis: 2, flexGrow: 2}}
        ref={flatList}
        contentContainerStyle={{paddingVertical: 16}}
        onContentSizeChange={scrollToEnd}
        data={messages}
        renderItem={({item}) => <MessageHandler item={item} />}
        keyExtractor={message => message.id}
        ListFooterComponent={waitingForTutor ? <LoadingBotResponse /> : null}
      />

      <View style={{justifyContent: 'flex-end', marginTop: 8}}>
        {!loadingResponse && (
          <QuickReplies replies={quickReplies} onSelect={sendMessage} />
        )}
        <InputMessage
          currentMessage={currentMessage}
          disabled={loadingResponse}
          handleFocus={scrollToEnd}
          handleAddNewMessage={() => sendMessage()}
          handleMessageChange={setCurrentMessage}
        />
      </View>
    </ChatWrapper>
  );
}
